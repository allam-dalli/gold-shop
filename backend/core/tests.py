from django.test import SimpleTestCase
from rest_framework.exceptions import ValidationError

from .views import ContactMessageInputSerializer


class ContactMessageInputSerializerTests(SimpleTestCase):
    def validate_payload(self, name, phone):
        serializer = ContactMessageInputSerializer(data={
            'name': name,
            'phone': phone,
            'subject': 'تست',
            'message': 'پیام آزمایشی',
        })
        return serializer.is_valid(), serializer.errors, serializer.validated_data if serializer.is_valid() else {}

    def test_name_rejects_digits_and_symbols(self):
        for invalid_name in ('Ali123', 'Ali@@', '12345'):
            with self.subTest(name=invalid_name):
                is_valid, errors, _ = self.validate_payload(invalid_name, '09123456789')
                self.assertFalse(is_valid)
                self.assertIn('name', errors)

    def test_name_accepts_persian_and_english_letters(self):
        for valid_name in ('علی رضایی', 'Ali Rezaei', 'علی‌رضایی', "O'Neil"):
            with self.subTest(name=valid_name):
                is_valid, errors, _ = self.validate_payload(valid_name, '09123456789')
                self.assertTrue(is_valid, errors)

    def test_phone_rejects_letters_and_internal_spaces(self):
        for invalid_phone in ('abcdefgh', '0912 345 6789', '0912abc6789'):
            with self.subTest(phone=invalid_phone):
                is_valid, errors, _ = self.validate_payload('علی رضایی', invalid_phone)
                self.assertFalse(is_valid)
                self.assertIn('phone', errors)

    def test_phone_accepts_persian_digits_and_normalizes_them(self):
        is_valid, errors, data = self.validate_payload('علی رضایی', '۰۹۱۲۳۴۵۶۷۸۹')
        self.assertTrue(is_valid, errors)
        self.assertEqual(data['phone'], '09123456789')

    def test_phone_accepts_international_iran_format_and_normalizes_it(self):
        is_valid, errors, data = self.validate_payload('Ali Rezaei', '+989123456789')
        self.assertTrue(is_valid, errors)
        self.assertEqual(data['phone'], '09123456789')
