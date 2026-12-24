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
