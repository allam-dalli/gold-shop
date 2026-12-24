from django.db import migrations, models


def seed_managed_pages(apps, schema_editor):
    AboutPageContent = apps.get_model('core', 'AboutPageContent')
    LicensePageContent = apps.get_model('core', 'LicensePageContent')
    BusinessLicense = apps.get_model('core', 'BusinessLicense')

    AboutPageContent.objects.get_or_create(
        pk=1,
        defaults={
            'title_line_one': 'داستان ما؛',
            'title_line_two': 'از تجارت بزرگ تا اصالت در هر گرم طلا',
            'story_paragraph_one': 'گروه تجاری ما فعالیت خود را از سال ۱۳۸۰ در عرصه‌های مختلف اقتصادی از جمله واردات و صادرات و ساخت‌وساز آغاز کرده است. پس از سال‌ها تجربه و کسب اعتماد هموطنان، در سال ۱۴۰۵ تصمیم گرفتیم با ورود به صنعت طلا و جواهر، گامی نوین در ارائه خدمات به مشتریان عزیز برداریم.',
            'story_paragraph_two': 'ما در گالری طلا، با بهره‌گیری از تجربه چندین ساله در تجارت، اصل را بر شفافیت کامل گذاشته‌ایم. تمام محصولات دارای فاکتور رسمی، ضمانت اصالت و قیمت‌گذاری شفاف (تفکیک اجرت و سود) هستند. ما در کنار فروش آنلاین، آماده ارائه مشاوره حضوری در فروشگاه فیزیکی خود هستیم.',
            'experience_years': 25,
            'loyal_customers': 5000,
            'contact_intro': 'برای مشاوره، پیگیری سفارش یا هرگونه سوال، از راه‌های زیر با ما در تماس باشید.',
            'address': '',
            'landline_phone': '',
            'mobile_phone': '',
            'weekday_hours': 'شنبه تا پنجشنبه: ۹ صبح الی ۲۰',
            'friday_hours': 'جمعه‌ها: تعطیل',
            'map_url': '',
            'meta_title': 'درباره ما | گالری طلا',
            'meta_desc': 'با داستان، راه‌های ارتباطی و اطلاعات فروشگاه گالری طلا آشنا شوید.',
        },
    )
    LicensePageContent.objects.get_or_create(
        pk=1,
        defaults={
            'intro': 'در این صفحه وضعیت مجوزها و اطلاعات قابل استعلام فروشگاه را به‌صورت شفاف منتشر می‌کنیم. اطلاعات رسمی هر مجوز پس از دریافت و ثبت آن در همین صفحه قرار خواهد گرفت.',
            'store_name': 'گالری طلا',
            'entity_type': 'حقیقی',
            'province': 'البرز',
            'meta_title': 'مجوزها و اعتبارسنجی | گالری طلا',
            'meta_desc': 'وضعیت مجوزهای فروشگاه گالری طلا و اطلاعات استعلام رسمی آن‌ها.',
        },
    )
    BusinessLicense.objects.get_or_create(
        code='enamad',
        defaults={
            'title': 'نماد اعتماد الکترونیکی (اینماد)',
            'description': 'در حال حاضر اینماد برای فروشگاه دریافت نشده است. اطلاعات و لینک استعلام رسمی پس از دریافت در این بخش منتشر خواهد شد.',
            'status': 'not_obtained',
            'sort_order': 10,
        },
    )
    BusinessLicense.objects.get_or_create(
        code='union',
        defaults={
            'title': 'پروانه کسب اتحادیه طلا',
            'description': 'در حال حاضر پروانه کسب برای فروشگاه دریافت نشده است. اطلاعات و لینک استعلام رسمی پس از دریافت در این بخش منتشر خواهد شد.',
            'status': 'not_obtained',
            'sort_order': 20,
        },
    )


class Migration(migrations.Migration):
    dependencies = [
        ('core', '0002_contactmessage'),
    ]

    operations = [
        migrations.CreateModel(
            name='AboutPageContent',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('title_line_one', models.CharField(max_length=160, verbose_name='عنوان اصلی - خط اول')),
                ('title_line_two', models.CharField(max_length=200, verbose_name='عنوان اصلی - خط دوم')),
                ('story_paragraph_one', models.TextField(verbose_name='متن معرفی - پاراگراف اول')),
                ('story_paragraph_two', models.TextField(verbose_name='متن معرفی - پاراگراف دوم')),
                ('experience_years', models.PositiveIntegerField(default=0, verbose_name='سال تجربه')),
                ('loyal_customers', models.PositiveIntegerField(default=0, verbose_name='تعداد مشتریان وفادار')),
                ('store_image_url', models.URLField(blank=True, verbose_name='آدرس تصویر فروشگاه')),
                ('store_image_alt', models.CharField(blank=True, max_length=200, verbose_name='متن جایگزین تصویر')),
                ('contact_intro', models.TextField(verbose_name='متن معرفی بخش تماس')),
                ('address', models.TextField(blank=True, verbose_name='آدرس فروشگاه')),
                ('landline_phone', models.CharField(blank=True, max_length=30, verbose_name='تلفن ثابت')),
                ('mobile_phone', models.CharField(blank=True, max_length=30, verbose_name='تلفن همراه')),
                ('weekday_hours', models.CharField(blank=True, max_length=160, verbose_name='ساعات کاری روزهای شنبه تا پنجشنبه')),
                ('friday_hours', models.CharField(blank=True, max_length=160, verbose_name='ساعات کاری جمعه')),
                ('map_url', models.URLField(blank=True, verbose_name='لینک مسیریابی در نشان')),
                ('meta_title', models.CharField(blank=True, max_length=200, verbose_name='عنوان سئو')),
                ('meta_desc', models.TextField(blank=True, verbose_name='توضیحات سئو')),
                ('is_active', models.BooleanField(default=True, verbose_name='نمایش صفحه')),
                ('updated_at', models.DateTimeField(auto_now=True, verbose_name='آخرین ویرایش')),
            ],
            options={'verbose_name': 'محتوای صفحه درباره ما', 'verbose_name_plural': 'محتوای صفحه درباره ما'},
        ),
        migrations.CreateModel(
            name='LicensePageContent',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('intro', models.TextField(verbose_name='متن معرفی صفحه')),
                ('store_name', models.CharField(blank=True, max_length=120, verbose_name='نام فروشگاه')),
                ('entity_type', models.CharField(blank=True, max_length=80, verbose_name='نوع شخصیت')),
                ('province', models.CharField(blank=True, max_length=100, verbose_name='استان')),
                ('meta_title', models.CharField(blank=True, max_length=200, verbose_name='عنوان سئو')),
                ('meta_desc', models.TextField(blank=True, verbose_name='توضیحات سئو')),
                ('is_active', models.BooleanField(default=True, verbose_name='نمایش صفحه')),
                ('updated_at', models.DateTimeField(auto_now=True, verbose_name='آخرین ویرایش')),
            ],
            options={'verbose_name': 'تنظیمات صفحه مجوزها', 'verbose_name_plural': 'تنظیمات صفحه مجوزها'},
        ),
        migrations.CreateModel(
            name='BusinessLicense',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('code', models.CharField(choices=[('enamad', 'اینماد'), ('union', 'پروانه کسب اتحادیه'), ('other', 'سایر مجوزها')], max_length=20, unique=True, verbose_name='نوع مجوز')),
                ('title', models.CharField(max_length=160, verbose_name='عنوان مجوز')),
                ('description', models.TextField(blank=True, verbose_name='توضیحات و وضعیت مجوز')),
                ('status', models.CharField(choices=[('not_obtained', 'دریافت نشده'), ('in_progress', 'در حال پیگیری'), ('issued', 'دریافت شده')], default='not_obtained', max_length=20, verbose_name='وضعیت')),
                ('license_number', models.CharField(blank=True, max_length=100, verbose_name='شماره مجوز')),
                ('verification_url', models.URLField(blank=True, verbose_name='لینک استعلام رسمی')),
                ('issued_at', models.DateField(blank=True, null=True, verbose_name='تاریخ صدور')),
                ('expires_at', models.DateField(blank=True, null=True, verbose_name='تاریخ اعتبار تا')),
                ('is_active', models.BooleanField(default=True, verbose_name='نمایش در سایت')),
                ('sort_order', models.PositiveIntegerField(default=0, verbose_name='ترتیب نمایش')),
            ],
            options={'ordering': ['sort_order', 'id'], 'verbose_name': 'مجوز فروشگاه', 'verbose_name_plural': 'مجوزهای فروشگاه'},
        ),
        migrations.RunPython(seed_managed_pages, migrations.RunPython.noop),
    ]
