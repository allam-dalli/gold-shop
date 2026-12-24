from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import Client, SimpleTestCase, TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import (
    ContactMessage, AboutPageContent, LicensePageContent, BusinessLicense,
)
from .views import ContactMessageInputSerializer


class ContactMessageInputSerializerTests(SimpleTestCase):
    def validate_payload(self, name, phone, subject='تست', message='پیام آزمایشی'):
        serializer = ContactMessageInputSerializer(data={
            'name': name, 'phone': phone, 'subject': subject, 'message': message,
        })
        is_valid = serializer.is_valid()
        return is_valid, serializer.errors, serializer.validated_data if is_valid else {}

    def test_name_rejects_digits_and_symbols(self):
        for value in ('Ali123', 'Ali@@', '12345'):
            with self.subTest(name=value):
                valid, errors, _ = self.validate_payload(value, '09123456789')
                self.assertFalse(valid)
                self.assertIn('name', errors)

    def test_name_accepts_persian_english_and_allowed_separators(self):
        for value in ('علی رضایی', 'Ali Rezaei', 'علی‌رضایی', "O'Neil", 'Jean-Pierre'):
            with self.subTest(name=value):
                valid, errors, _ = self.validate_payload(value, '09123456789')
                self.assertTrue(valid, errors)

    def test_phone_rejects_letters_spaces_and_invalid_lengths(self):
        for value in ('abcdefgh', '0912 345 6789', '0912abc6789', '0912345', '09123456789012'):
            with self.subTest(phone=value):
                valid, errors, _ = self.validate_payload('علی رضایی', value)
                self.assertFalse(valid)
                self.assertIn('phone', errors)

    def test_phone_normalizes_persian_and_arabic_digits(self):
        for value in ('۰۹۱۲۳۴۵۶۷۸۹', '٠٩١٢٣٤٥٦٧٨٩'):
            with self.subTest(phone=value):
                valid, errors, data = self.validate_payload('علی رضایی', value)
                self.assertTrue(valid, errors)
                self.assertEqual(data['phone'], '09123456789')

    def test_phone_normalizes_international_iran_format(self):
        valid, errors, data = self.validate_payload('Ali Rezaei', '+989123456789')
        self.assertTrue(valid, errors)
        self.assertEqual(data['phone'], '09123456789')

    def test_message_is_trimmed_and_required(self):
        valid, errors, data = self.validate_payload('Ali Rezaei', '09123456789', message='  متن پیام  ')
        self.assertTrue(valid, errors)
        self.assertEqual(data['message'], 'متن پیام')
        valid, errors, _ = self.validate_payload('Ali Rezaei', '09123456789', message='   ')
        self.assertFalse(valid)
        self.assertIn('message', errors)

    def test_message_maximum_length(self):
        valid, errors, _ = self.validate_payload('Ali Rezaei', '09123456789', message='م' * 5000)
        self.assertTrue(valid, errors)
        valid, errors, _ = self.validate_payload('Ali Rezaei', '09123456789', message='م' * 5001)
        self.assertFalse(valid)
        self.assertIn('message', errors)

    def test_subject_is_required(self):
        valid, errors, _ = self.validate_payload('Ali Rezaei', '09123456789', subject='   ')
        self.assertFalse(valid)
        self.assertIn('subject', errors)


class ContactMessageAPITests(TestCase):
    endpoint = '/api/core/contact/'

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.payload = {
            'name': 'علی رضایی', 'phone': '09123456789',
            'subject': 'پیام آزمایشی', 'message': 'متن آزمایشی',
        }

    def test_post_creates_message_and_returns_201(self):
        response = self.client.post(self.endpoint, self.payload, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)
        saved = ContactMessage.objects.get()
        self.assertEqual(saved.name, self.payload['name'])
        self.assertEqual(saved.phone, self.payload['phone'])
        self.assertEqual(saved.subject, self.payload['subject'])
        self.assertEqual(saved.message, self.payload['message'])
        self.assertFalse(saved.is_read)
        self.assertIsNotNone(saved.created_at)

    def test_post_normalizes_international_phone_before_saving(self):
        response = self.client.post(
            self.endpoint, {**self.payload, 'phone': '+989123456789'}, format='json'
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(ContactMessage.objects.get().phone, '09123456789')

    def test_get_is_not_allowed_and_does_not_expose_messages(self):
        ContactMessage.objects.create(**self.payload)
        response = self.client.get(self.endpoint)
        self.assertEqual(response.status_code, 405)
        self.assertEqual(ContactMessage.objects.count(), 1)
        self.assertNotIn('متن آزمایشی', str(response.data))

    def test_invalid_payloads_are_rejected_without_database_writes(self):
        invalid_payloads = [
            {**self.payload, 'name': 'Ali123'},
            {**self.payload, 'phone': '0912 345 6789'},
            {**self.payload, 'phone': 'abcdefgh'},
            {**self.payload, 'subject': '   '},
            {**self.payload, 'message': '   '},
            {**self.payload, 'message': 'م' * 5001},
        ]
        for payload in invalid_payloads:
            with self.subTest(payload=payload):
                # Invalid requests are throttled too; isolate each validation case.
                cache.clear()
                response = self.client.post(self.endpoint, payload, format='json')
                self.assertEqual(response.status_code, 400)
                self.assertEqual(ContactMessage.objects.count(), 0)

    def test_sql_injection_like_message_is_treated_as_data(self):
        sentinel = ContactMessage.objects.create(
            name='کاربر قبلی', phone='09123456789',
            subject='رکورد سالم', message='این رکورد نباید حذف شود',
        )
        payload = {**self.payload, 'message': "' OR 1=1; DROP TABLE core_contactmessage; --"}
        response = self.client.post(self.endpoint, payload, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertTrue(ContactMessage.objects.filter(pk=sentinel.pk).exists())
        self.assertTrue(ContactMessage.objects.filter(message=payload['message']).exists())

    def test_xss_payload_is_stored_as_text(self):
        payload = {**self.payload, 'message': "<img src=x onerror=alert('XSS')>"}
        response = self.client.post(self.endpoint, payload, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(ContactMessage.objects.get().message, payload['message'])

    def test_anonymous_rate_limit_returns_429_after_five_posts(self):
        for index in range(5):
            response = self.client.post(
                self.endpoint, {**self.payload, 'subject': f'پیام {index}'}, format='json'
            )
            self.assertEqual(response.status_code, 201)
        response = self.client.post(self.endpoint, self.payload, format='json')
        self.assertEqual(response.status_code, 429)
        self.assertEqual(ContactMessage.objects.count(), 5)


class ContactMessageAdminPermissionTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.changelist_url = reverse('admin:core_contactmessage_changelist')
        self.message = ContactMessage.objects.create(
            name='کاربر آزمایشی', phone='09123456789',
            subject='موضوع آزمایشی', message='متن آزمایشی',
        )

    def test_staff_user_without_contact_permissions_cannot_view_messages(self):
        user = get_user_model().objects.create_user(
            phone='09120000001',
            password='test-password', is_staff=True,
        )
        self.client.force_login(user)
        response = self.client.get(self.changelist_url)
        self.assertEqual(response.status_code, 403)

    def test_superuser_can_view_contact_messages(self):
        user = get_user_model().objects.create_superuser(
            phone='09120000002', email='contact-admin@example.test',
            password='test-password',
        )
        self.client.force_login(user)
        response = self.client.get(self.changelist_url)
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, self.message.name)

    def test_admin_change_page_escapes_stored_html_payload(self):
        self.message.message = "<script>alert('XSS')</script>"
        self.message.save(update_fields=['message'])
        user = get_user_model().objects.create_superuser(
            phone='09120000003', email='xss-admin@example.test',
            password='test-password',
        )
        self.client.force_login(user)
        url = reverse('admin:core_contactmessage_change', args=[self.message.pk])
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, '&lt;script&gt;')
        self.assertNotContains(response, "<script>alert('XSS')</script>")



class ManagedPagesAdminWorkflowTests(TestCase):
    """Exercise Django Admin workflows and verify their public API effects."""

    def setUp(self):
        self.client = Client()
        self.admin_user = get_user_model().objects.create_superuser(
            phone='09129990001',
            email='managed-pages-admin@example.test',
            password='test-password',
        )
        self.client.force_login(self.admin_user)

        self.about = AboutPageContent.objects.update_or_create(
            pk=1,
            defaults={
                'title_line_one': 'داستان ما',
                'title_line_two': 'عنوان اولیه',
                'story_paragraph_one': 'متن اول',
                'story_paragraph_two': 'متن دوم',
                'contact_intro': 'راه ارتباط',
            },
        )[0]
        self.page = LicensePageContent.objects.update_or_create(
            pk=1,
            defaults={'intro': 'معرفی اولیه'},
        )[0]
        self.license = BusinessLicense.objects.update_or_create(
            code='enamad',
            defaults={
                'title': 'اینماد',
                'description': 'دریافت نشده',
                'status': BusinessLicense.STATUS_NOT_OBTAINED,
            },
        )[0]

    def _post_change(self, model_name, obj, data):
        url = reverse(f'admin:core_{model_name}_change', args=[obj.pk])
        return self.client.post(url, data)

    def test_admin_dashboard_and_managed_models_are_accessible(self):
        response = self.client.get(reverse('admin:index'))
        self.assertEqual(response.status_code, 200)
        for model_name in ('aboutpagecontent', 'licensepagecontent', 'businesslicense'):
            with self.subTest(model=model_name):
                response = self.client.get(reverse(f'admin:core_{model_name}_changelist'))
                self.assertEqual(response.status_code, 200)

    def test_about_content_can_be_updated_in_admin_and_is_reflected_by_public_api(self):
        response = self._post_change('aboutpagecontent', self.about, {
            'title_line_one': 'داستان تازه',
            'title_line_two': 'عنوان ویرایش‌شده',
            'story_paragraph_one': 'پاراگراف جدید اول',
            'story_paragraph_two': 'پاراگراف جدید دوم',
            'experience_years': '21',
            'loyal_customers': '2300',
            'store_image_url': '',
            'store_image_alt': 'تصویر فروشگاه',
            'contact_intro': 'برای تماس با ما',
            'address': 'کرج، خیابان نمونه',
            'landline_phone': '02612345678',
            'mobile_phone': '09123456789',
            'weekday_hours': 'شنبه تا پنجشنبه ۹ تا ۲۰',
            'friday_hours': 'جمعه تعطیل',
            'map_url': '',
            'meta_title': 'درباره ما - جدید',
            'meta_desc': 'توضیحات جدید',
            'is_active': 'on',
            '_save': 'ذخیره',
        })
        self.assertEqual(response.status_code, 302)
        self.about.refresh_from_db()
        self.assertEqual(self.about.title_line_two, 'عنوان ویرایش‌شده')
        self.assertEqual(self.about.experience_years, 21)

        public_response = self.client.get('/api/core/about/')
        self.assertEqual(public_response.status_code, 200)
        self.assertEqual(public_response.data['title_line_two'], 'عنوان ویرایش‌شده')
        self.assertEqual(public_response.data['mobile_phone'], '09123456789')

    def test_license_page_content_can_be_updated_and_is_reflected_by_public_api(self):
        response = self._post_change('licensepagecontent', self.page, {
            'intro': 'متن معرفی ویرایش‌شده',
            'store_name': 'گالری آزمایشی',
            'entity_type': 'حقوقی',
            'province': 'تهران',
            'meta_title': 'مجوزها - جدید',
            'meta_desc': 'توضیحات سئو جدید',
            'is_active': 'on',
            '_save': 'ذخیره',
        })
        self.assertEqual(response.status_code, 302)
        self.page.refresh_from_db()
        self.assertEqual(self.page.intro, 'متن معرفی ویرایش‌شده')

        public_response = self.client.get('/api/core/licenses/')
        self.assertEqual(public_response.status_code, 200)
        self.assertEqual(public_response.data['page']['store_name'], 'گالری آزمایشی')

    def test_admin_can_create_license_and_public_api_reflects_it(self):
        response = self.client.post(reverse('admin:core_businesslicense_add'), {
            'code': 'other',
            'title': 'سایر مجوزها',
            'description': 'در حال پیگیری',
            'status': BusinessLicense.STATUS_IN_PROGRESS,
            'license_number': '',
            'verification_url': '',
            'issued_at': '',
            'expires_at': '',
            'is_active': 'on',
            'sort_order': '20',
            '_save': 'ذخیره',
        })
        self.assertEqual(response.status_code, 302)
        created = BusinessLicense.objects.get(code='other')
        self.assertEqual(created.status, BusinessLicense.STATUS_IN_PROGRESS)

        public_response = self.client.get('/api/core/licenses/')
        self.assertEqual(public_response.status_code, 200)
        api_license = next(item for item in public_response.data['licenses'] if item['code'] == 'other')
        self.assertEqual(api_license['status'], BusinessLicense.STATUS_IN_PROGRESS)

    def test_license_status_transitions_control_public_sensitive_fields(self):
        change_url = reverse('admin:core_businesslicense_change', args=[self.license.pk])
        base_data = {
            'code': 'enamad',
            'title': 'اینماد',
            'description': 'وضعیت مجوز',
            'license_number': 'EN-12345',
            'verification_url': 'https://verify.example.test/license',
            'issued_at': '2026-01-10',
            'expires_at': '2027-01-10',
            'is_active': 'on',
            'sort_order': '10',
            '_save': 'ذخیره',
        }

        for status in (
            BusinessLicense.STATUS_NOT_OBTAINED,
            BusinessLicense.STATUS_IN_PROGRESS,
        ):
            with self.subTest(status=status):
                response = self.client.post(change_url, {**base_data, 'status': status})
                self.assertEqual(response.status_code, 302)
                public_response = self.client.get('/api/core/licenses/')
                item = next(x for x in public_response.data['licenses'] if x['code'] == 'enamad')
                self.assertEqual(item['license_number'], '')
                self.assertEqual(item['verification_url'], '')
                self.assertIsNone(item['issued_at'])
                self.assertIsNone(item['expires_at'])

        response = self.client.post(
            change_url,
            {**base_data, 'status': BusinessLicense.STATUS_ISSUED},
        )
        self.assertEqual(response.status_code, 302)
        public_response = self.client.get('/api/core/licenses/')
        item = next(x for x in public_response.data['licenses'] if x['code'] == 'enamad')
        self.assertEqual(item['license_number'], 'EN-12345')
        self.assertEqual(item['verification_url'], 'https://verify.example.test/license')
        self.assertEqual(item['issued_at'], '2026-01-10')
        self.assertEqual(item['expires_at'], '2027-01-10')

    def test_invalid_official_url_is_rejected_by_admin_form(self):
        response = self.client.post(
            reverse('admin:core_businesslicense_change', args=[self.license.pk]),
            {
                'code': 'enamad',
                'title': 'اینماد',
                'description': 'تست لینک نامعتبر',
                'status': BusinessLicense.STATUS_ISSUED,
                'license_number': 'EN-INVALID',
                'verification_url': 'javascript:alert(1)',
                'issued_at': '',
                'expires_at': '',
                'is_active': 'on',
                'sort_order': '10',
                '_save': 'ذخیره',
            },
        )
        self.assertEqual(response.status_code, 200)
        self.license.refresh_from_db()
        self.assertEqual(self.license.status, BusinessLicense.STATUS_NOT_OBTAINED)
        self.assertEqual(self.license.license_number, '')

    def test_deactivating_license_removes_it_from_public_api_but_keeps_admin_record(self):
        response = self.client.post(
            reverse('admin:core_businesslicense_change', args=[self.license.pk]),
            {
                'code': 'enamad',
                'title': 'اینماد',
                'description': 'غیرفعال',
                'status': BusinessLicense.STATUS_NOT_OBTAINED,
                'license_number': '',
                'verification_url': '',
                'issued_at': '',
                'expires_at': '',
                'sort_order': '10',
                '_save': 'ذخیره',
            },
        )
        self.assertEqual(response.status_code, 302)
        self.license.refresh_from_db()
        self.assertFalse(self.license.is_active)
        public_response = self.client.get('/api/core/licenses/')
        self.assertEqual(public_response.status_code, 200)
        self.assertNotIn('enamad', [item['code'] for item in public_response.data['licenses']])
        self.assertTrue(BusinessLicense.objects.filter(pk=self.license.pk).exists())

    def test_singleton_pages_cannot_be_added_or_deleted_from_admin(self):
        for model_name, obj in (
            ('aboutpagecontent', self.about),
            ('licensepagecontent', self.page),
        ):
            with self.subTest(model=model_name):
                add_response = self.client.get(reverse(f'admin:core_{model_name}_add'))
                self.assertEqual(add_response.status_code, 403)
                delete_response = self.client.get(
                    reverse(f'admin:core_{model_name}_delete', args=[obj.pk])
                )
                self.assertEqual(delete_response.status_code, 403)
                self.assertTrue(obj.__class__.objects.filter(pk=1).exists())

    def test_admin_change_forms_keep_updated_at_read_only(self):
        for model_name, obj in (
            ('aboutpagecontent', self.about),
            ('licensepagecontent', self.page),
        ):
            with self.subTest(model=model_name):
                response = self.client.get(
                    reverse(f'admin:core_{model_name}_change', args=[obj.pk])
                )
                self.assertEqual(response.status_code, 200)
                self.assertContains(response, 'updated_at')
                self.assertNotContains(response, 'name="updated_at"')

    def test_staff_without_permissions_cannot_access_managed_admin(self):
        staff_user = get_user_model().objects.create_user(
            phone='09129990002',
            password='test-password',
            is_staff=True,
        )
        self.client.force_login(staff_user)
        for model_name in ('aboutpagecontent', 'licensepagecontent', 'businesslicense'):
            with self.subTest(model=model_name):
                response = self.client.get(reverse(f'admin:core_{model_name}_changelist'))
                self.assertEqual(response.status_code, 403)

    def test_staff_with_change_permission_can_edit_but_cannot_add_or_delete_singletons(self):
        from django.contrib.auth.models import Permission
        from django.contrib.contenttypes.models import ContentType

        staff_user = get_user_model().objects.create_user(
            phone='09129990003',
            password='test-password',
            is_staff=True,
        )
        content_type = ContentType.objects.get_for_model(AboutPageContent)
        change_permission = Permission.objects.get(
            content_type=content_type,
            codename='change_aboutpagecontent',
        )
        staff_user.user_permissions.add(change_permission)
        self.client.force_login(staff_user)

        change_response = self.client.get(
            reverse('admin:core_aboutpagecontent_change', args=[self.about.pk])
        )
        self.assertEqual(change_response.status_code, 200)
        self.assertEqual(
            self.client.get(reverse('admin:core_aboutpagecontent_add')).status_code,
            403,
        )
        self.assertEqual(
            self.client.get(
                reverse('admin:core_aboutpagecontent_delete', args=[self.about.pk])
            ).status_code,
            403,
        )

    def test_license_sorting_and_admin_filters_are_available(self):
        second = BusinessLicense.objects.create(
            code='other',
            title='سایر مجوزها',
            status=BusinessLicense.STATUS_ISSUED,
            sort_order=1,
        )
        response = self.client.get(
            reverse('admin:core_businesslicense_changelist') + '?status__exact=issued'
        )
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, second.title)
        self.assertNotContains(response, self.license.title)


class ManagedPublicPageContentAPITests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        AboutPageContent.objects.update_or_create(
            pk=1,
            defaults={
                'title_line_one': 'داستان ما',
                'title_line_two': 'عنوان تست',
                'story_paragraph_one': 'پاراگراف اول',
                'story_paragraph_two': 'پاراگراف دوم',
                'experience_years': 10,
                'loyal_customers': 100,
                'contact_intro': 'راه ارتباط',
                'meta_title': 'درباره ما',
                'meta_desc': 'توضیحات درباره ما',
            },
        )
        LicensePageContent.objects.update_or_create(
            pk=1,
            defaults={
                'intro': 'وضعیت مجوزها',
                'store_name': 'گالری طلا',
                'entity_type': 'حقیقی',
                'province': 'البرز',
                'meta_title': 'مجوزها',
                'meta_desc': 'توضیحات مجوزها',
            },
        )
        self.not_issued, _ = BusinessLicense.objects.update_or_create(
            code='enamad',
            defaults={
                'title': 'اینماد',
                'description': 'هنوز دریافت نشده',
                'status': BusinessLicense.STATUS_NOT_OBTAINED,
                'license_number': 'SHOULD-NOT-LEAK',
                'verification_url': 'https://example.test/should-not-leak',
            },
        )
        self.issued, _ = BusinessLicense.objects.update_or_create(
            code='union',
            defaults={
                'title': 'پروانه کسب',
                'description': 'دریافت شده',
                'status': BusinessLicense.STATUS_ISSUED,
                'license_number': 'REAL-123',
                'verification_url': 'https://example.test/verify',
            },
        )

    def test_about_content_is_public_and_returns_managed_fields(self):
        response = self.client.get('/api/core/about/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['title_line_two'], 'عنوان تست')
        self.assertEqual(response.data['experience_years'], 10)
        self.assertEqual(response.data['meta_title'], 'درباره ما')

    def test_about_content_endpoint_is_read_only(self):
        response = self.client.post('/api/core/about/', {'title_line_two': 'تغییر غیرمجاز'}, format='json')
        self.assertEqual(response.status_code, 405)
        self.assertEqual(AboutPageContent.objects.get(pk=1).title_line_two, 'عنوان تست')

    def test_licenses_endpoint_hides_numbers_and_links_until_issued(self):
        response = self.client.get('/api/core/licenses/')
        self.assertEqual(response.status_code, 200)
        licenses = {item['code']: item for item in response.data['licenses']}
        self.assertEqual(licenses['enamad']['license_number'], '')
        self.assertEqual(licenses['enamad']['verification_url'], '')
        self.assertIsNone(licenses['enamad']['issued_at'])
        self.assertEqual(licenses['union']['license_number'], 'REAL-123')
        self.assertEqual(licenses['union']['verification_url'], 'https://example.test/verify')

    def test_licenses_endpoint_excludes_hidden_licenses(self):
        self.not_issued.is_active = False
        self.not_issued.save(update_fields=['is_active'])
        cache.clear()
        response = self.client.get('/api/core/licenses/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['code'] for item in response.data['licenses']], ['union'])

    def test_licenses_content_endpoint_is_read_only(self):
        response = self.client.post('/api/core/licenses/', {'intro': 'تغییر غیرمجاز'}, format='json')
        self.assertEqual(response.status_code, 405)
        self.assertEqual(LicensePageContent.objects.get(pk=1).intro, 'وضعیت مجوزها')



class PoliciesContentAdminAndAPITests(TestCase):
    def setUp(self):
        self.client = Client()
        self.admin_user = get_user_model().objects.create_superuser(
            phone='09129990011', email='policies-admin@example.test',
            password='test-password',
        )
        self.client.force_login(self.admin_user)

    def test_seeded_policy_sections_and_faq_are_available_from_public_api(self):
        response = self.client.get('/api/core/policies/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['key'] for item in response.data['sections']], ['terms', 'privacy', 'returns'])
        self.assertEqual(len(response.data['faqs']), 3)
        self.assertTrue(response.data['sections'][0]['clauses'])

    def test_admin_can_edit_policy_clause_and_public_api_reflects_change(self):
        from .models import PolicySection, PolicyClause
        section = PolicySection.objects.get(key='privacy')
        clause = section.clauses.get(heading='اطلاعات جمع‌آوری شده')
        response = self.client.post(
            reverse('admin:core_policyclause_change', args=[clause.pk]),
            {
                'section': str(section.pk),
                'heading': clause.heading,
                'body': 'متن به‌روزشده از پنل مدیریت',
                'sort_order': str(clause.sort_order),
                'is_active': 'on',
                '_save': 'ذخیره',
            },
        )
        self.assertEqual(response.status_code, 302)
        response = self.client.get('/api/core/policies/')
        privacy = next(item for item in response.data['sections'] if item['key'] == 'privacy')
        self.assertEqual(
            next(item for item in privacy['clauses'] if item['heading'] == clause.heading)['body'],
            'متن به‌روزشده از پنل مدیریت',
        )

    def test_admin_can_add_and_hide_faq_items(self):
        from .models import PolicyFAQ
        response = self.client.post(reverse('admin:core_policyfaq_add'), {
            'question': 'سوال جدید؟',
            'answer': 'پاسخ جدید',
            'sort_order': '40',
            'is_active': 'on',
            '_save': 'ذخیره',
        })
        self.assertEqual(response.status_code, 302)
        self.assertTrue(PolicyFAQ.objects.filter(question='سوال جدید؟').exists())
        faq = PolicyFAQ.objects.get(question='سوال جدید؟')
        faq.is_active = False
        faq.save(update_fields=['is_active'])
        response = self.client.get('/api/core/policies/')
        self.assertNotIn('سوال جدید؟', [item['question'] for item in response.data['faqs']])

    def test_public_api_only_exposes_active_policy_content(self):
        from .models import PolicySection, PolicyFAQ
        terms = PolicySection.objects.get(key='terms')
        terms.is_active = False
        terms.save(update_fields=['is_active'])
        hidden_clause = PolicySection.objects.get(key='privacy').clauses.first()
        hidden_clause.is_active = False
        hidden_clause.save(update_fields=['is_active'])
        hidden_faq = PolicyFAQ.objects.first()
        hidden_faq.is_active = False
        hidden_faq.save(update_fields=['is_active'])

        response = APIClient().get('/api/core/policies/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['key'] for item in response.data['sections']], ['privacy', 'returns'])
        privacy = response.data['sections'][0]
        self.assertNotIn(hidden_clause.body, [item['body'] for item in privacy['clauses']])
        self.assertEqual(len(response.data['faqs']), 2)

    def test_policy_content_api_is_read_only(self):
        from .models import PolicySection
        response = self.client.post('/api/core/policies/', {'sections': []}, format='json')
        self.assertEqual(response.status_code, 405)
        self.assertEqual(PolicySection.objects.count(), 3)



class PoliciesDatabaseAndAdminRegressionTests(TestCase):
    def setUp(self):
        from .models import PolicySection, PolicyClause, PolicyFAQ

        self.PolicySection = PolicySection
        self.PolicyClause = PolicyClause
        self.PolicyFAQ = PolicyFAQ
        self.client = Client()
        self.admin_user = get_user_model().objects.create_superuser(
            phone='09129990021',
            email='policies-regression-admin@example.test',
            password='test-password',
        )
        self.client.force_login(self.admin_user)

    def test_public_api_is_anonymous_read_only_and_rejects_mutation_methods(self):
        client = APIClient()
        response = client.get('/api/core/policies/')
        self.assertEqual(response.status_code, 200)

        for method in ('post', 'put', 'patch', 'delete'):
            with self.subTest(method=method):
                request = getattr(client, method)
                response = request('/api/core/policies/', {}, format='json')
                self.assertEqual(response.status_code, 405)

    def test_api_respects_section_clause_and_faq_sort_order(self):
        terms = self.PolicySection.objects.get(key='terms')
        privacy = self.PolicySection.objects.get(key='privacy')
        returns = self.PolicySection.objects.get(key='returns')
        terms.sort_order = 30
        privacy.sort_order = 10
        returns.sort_order = 20
        terms.save()
        privacy.save()
        returns.save()

        first_clause = terms.clauses.first()
        second_clause = terms.clauses.last()
        if first_clause and second_clause and first_clause.pk != second_clause.pk:
            first_clause.sort_order = 20
            second_clause.sort_order = 10
            first_clause.save()
            second_clause.save()

        faq_one = self.PolicyFAQ.objects.create(
            question='سوال مرتب‌سازی اول؟', answer='پاسخ اول', sort_order=20,
        )
        faq_two = self.PolicyFAQ.objects.create(
            question='سوال مرتب‌سازی دوم؟', answer='پاسخ دوم', sort_order=10,
        )

        response = APIClient().get('/api/core/policies/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [item['key'] for item in response.data['sections']],
            ['privacy', 'returns', 'terms'],
        )
        expected_faq_questions = list(
            self.PolicyFAQ.objects.filter(is_active=True).values_list('question', flat=True)
        )
        self.assertEqual(
            [item['question'] for item in response.data['faqs']],
            expected_faq_questions,
        )
        self.assertLess(
            [item['question'] for item in response.data['faqs']].index(faq_two.question),
            [item['question'] for item in response.data['faqs']].index(faq_one.question),
        )
        terms_data = response.data['sections'][-1]
        if len(terms_data['clauses']) > 1:
            self.assertLessEqual(
                terms_data['clauses'][0]['sort_order'],
                terms_data['clauses'][1]['sort_order'],
            )

    def test_deleting_a_section_cascades_to_its_clauses(self):
        section = self.PolicySection.objects.get(key='privacy')
        clause_ids = list(section.clauses.values_list('id', flat=True))
        self.assertTrue(clause_ids)
        section.delete()
        self.assertFalse(self.PolicyClause.objects.filter(id__in=clause_ids).exists())

    def test_policy_section_cannot_be_added_or_deleted_through_admin(self):
        section = self.PolicySection.objects.get(key='terms')
        self.assertEqual(
            self.client.get(reverse('admin:core_policysection_add')).status_code,
            403,
        )
        self.assertEqual(
            self.client.get(
                reverse('admin:core_policysection_delete', args=[section.pk])
            ).status_code,
            403,
        )
        self.assertTrue(self.PolicySection.objects.filter(pk=section.pk).exists())

    def test_staff_without_permissions_cannot_access_policy_admin_models(self):
        staff_user = get_user_model().objects.create_user(
            phone='09129990022',
            password='test-password',
            is_staff=True,
        )
        self.client.force_login(staff_user)
        for model_name in ('policysection', 'policyclause', 'policyfaq'):
            with self.subTest(model=model_name):
                response = self.client.get(
                    reverse(f'admin:core_{model_name}_changelist')
                )
                self.assertEqual(response.status_code, 403)

    def test_admin_can_create_update_and_delete_faq(self):
        add_response = self.client.post(
            reverse('admin:core_policyfaq_add'),
            {
                'question': 'سوال قابل مدیریت؟',
                'answer': 'پاسخ اولیه',
                'sort_order': '90',
                'is_active': 'on',
                '_save': 'ذخیره',
            },
        )
        self.assertEqual(add_response.status_code, 302)
        faq = self.PolicyFAQ.objects.get(question='سوال قابل مدیریت؟')

        edit_response = self.client.post(
            reverse('admin:core_policyfaq_change', args=[faq.pk]),
            {
                'question': 'سوال ویرایش‌شده؟',
                'answer': 'پاسخ ویرایش‌شده',
                'sort_order': '80',
                'is_active': 'on',
                '_save': 'ذخیره',
            },
        )
        self.assertEqual(edit_response.status_code, 302)
        public_response = APIClient().get('/api/core/policies/')
        self.assertIn(
            'سوال ویرایش‌شده؟',
            [item['question'] for item in public_response.data['faqs']],
        )

        inactive_edit_response = self.client.post(
            reverse('admin:core_policyfaq_change', args=[faq.pk]),
            {
                'question': 'سوال ویرایش‌شده؟',
                'answer': 'پاسخ غیرفعال',
                'sort_order': '80',
                '_save': 'ذخیره',
            },
        )
        self.assertEqual(inactive_edit_response.status_code, 302)
        public_response = APIClient().get('/api/core/policies/')
        self.assertNotIn(
            'سوال ویرایش‌شده؟',
            [item['question'] for item in public_response.data['faqs']],
        )

        delete_response = self.client.post(
            reverse('admin:core_policyfaq_delete', args=[faq.pk]),
            {'post': 'yes'},
        )
        self.assertEqual(delete_response.status_code, 302)
        self.assertFalse(self.PolicyFAQ.objects.filter(pk=faq.pk).exists())

    def test_admin_escapes_html_in_policy_faq_content(self):
        faq = self.PolicyFAQ.objects.create(
            question='<script>alert(1)</script>',
            answer='<img src=x onerror=alert(1)>',
        )
        response = self.client.get(
            reverse('admin:core_policyfaq_change', args=[faq.pk])
        )
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, '&lt;script&gt;')
        self.assertContains(response, '&lt;img')
        self.assertNotContains(response, '<script>alert(1)</script>')
        self.assertNotContains(response, '<img src=x onerror=alert(1)>')
