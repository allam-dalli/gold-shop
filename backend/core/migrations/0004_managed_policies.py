from django.db import migrations, models
import django.db.models.deletion


def seed_policies(apps, schema_editor):
    PolicySection = apps.get_model('core', 'PolicySection')
    PolicyClause = apps.get_model('core', 'PolicyClause')
    PolicyFAQ = apps.get_model('core', 'PolicyFAQ')

    section_data = [
        ('terms', 'قوانین خرید', 'قوانین ثبت سفارش و خرید', 10, [
            ('', 'تمامی فرآیندهای خرید در گالری طلا بر اساس نرخ لحظه‌ای طلا انجام می‌شود. قیمت‌های نمایش داده شده شامل ارزش طلا، اجرت ساخت، سود فروشنده و مالیات بر ارزش افزوده به صورت کاملاً شفاف تفکیک شده است.', 10),
            ('۱. قفل قیمت (Price Lock)', 'هنگام ورود به صفحه پرداخت، قیمت محصولات به مدت ۱۵ دقیقه قفل می‌شود. در صورت اتمام این زمان و عدم پرداخت، سفارش لغو شده و قیمت‌ها بر اساس نرخ جدید به‌روزرسانی می‌شوند.', 20),
            ('۲. روش‌های پرداخت', 'شما می‌توانید از طریق درگاه‌های بانکی امن، کارت به کارت (پس از تأیید کارشناسان) یا پرداخت اقساطی (با احتساب کارمزد درگاه) سفارش خود را تکمیل کنید.', 30),
            ('۳. صدور فاکتور رسمی', 'برای تمامی سفارش‌ها، فاکتور رسمی با کد رهگیری معتبر صادر می‌شود. جهت صدور فاکتور، درج کد ملی خریدار الزامی است.', 40),
        ]),
        ('privacy', 'حریم خصوصی', 'سیاست حریم خصوصی', 20, [
            ('', 'امنیت اطلاعات شخصی شما برای ما از اهمیت بالایی برخوردار است. ما متعهد می‌شویم که اطلاعات شما را تنها در جهت بهبود خدمات و مطابق با قوانین جمهوری اسلامی ایران استفاده کنیم.', 10),
            ('اطلاعات جمع‌آوری شده', 'ما نام، شماره تماس، آدرس و کد ملی شما را صرفاً جهت صدور فاکتور رسمی و ارسال سفارش دریافت می‌کنیم.', 20),
            ('عدم اشتراک‌گذاری', 'اطلاعات شما به هیچ عنوان در اختیار اشخاص ثالث قرار نمی‌گیرد، مگر در مواردی که مراجع قانونی و قضایی درخواست کنند.', 30),
        ]),
        ('returns', 'شرایط مرجوعی', 'شرایط بازگشت و ضمانت', 30, [
            ('', 'فروشگاه ما متعهد به ارائه کالای اصل و باکیفیت است. در صورتی که کالای دریافتی با مشخصات ثبت شده مغایرت داشته باشد، می‌توانید درخواست مرجوعی ثبت کنید.', 10),
            ('مهلت بازگشت', 'شما تا ۷ روز پس از دریافت کالا فرصت دارید تا در صورت عدم استفاده و باز نشدن پلمب، درخواست مرجوعی خود را از طریق پنل کاربری ثبت کنید.', 20),
            ('استثناها (مهم)', 'توجه داشته باشید که طلای سفارشی و دست‌ساز، شمش‌های سرمایه‌گذاری و محصولاتی که شخصی‌سازی (مثل حکاکی) شده‌اند، به دلیل ماهیت خاص، شامل شرایط بازگشت نمی‌شوند.', 30),
        ]),
    ]
    for key, label, title, order, clauses in section_data:
        section, _ = PolicySection.objects.get_or_create(
            key=key,
            defaults={'tab_label': label, 'title': title, 'sort_order': order, 'is_active': True},
        )
        for heading, body, clause_order in clauses:
            PolicyClause.objects.get_or_create(
                section=section, heading=heading,
                defaults={'body': body, 'sort_order': clause_order, 'is_active': True},
            )

    faq_data = [
        ('اجرت ساخت چیست و چگونه محاسبه می‌شود؟', 'اجرت ساخت، هزینه‌ای است که بابت طراحی و ساخت زیورآلات دریافت می‌شود. در گالری طلا، درصد اجرت به صورت شفاف برای هر محصول مشخص شده است.', 10),
        ('آیا فاکتور رسمی صادر می‌شود؟', 'بله، برای تمامی خریدهای آنلاین و حضوری، فاکتور رسمی با کد رهگیری صادر می‌شود که نشان‌دهنده اصالت کالا است.', 20),
        ('ارسال کالا چگونه انجام می‌شود؟', 'تمامی مرسولات با پست پیشتاز یا تیپاکس و به صورت بیمه‌شده ارسال می‌شوند. همچنین امکان تحویل حضوری در فروشگاه البرز وجود دارد.', 30),
    ]
    for question, answer, order in faq_data:
        PolicyFAQ.objects.get_or_create(
            question=question,
            defaults={'answer': answer, 'sort_order': order, 'is_active': True},
        )


class Migration(migrations.Migration):
    dependencies = [('core', '0003_managed_about_and_licenses')]

    operations = [
        migrations.CreateModel(
            name='PolicySection',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('key', models.CharField(choices=[('terms', 'قوانین خرید'), ('privacy', 'حریم خصوصی'), ('returns', 'شرایط مرجوعی')], max_length=20, unique=True, verbose_name='بخش')),
                ('tab_label', models.CharField(max_length=80, verbose_name='عنوان تب')),
                ('title', models.CharField(max_length=200, verbose_name='عنوان بخش')),
                ('is_active', models.BooleanField(default=True, verbose_name='نمایش در سایت')),
                ('sort_order', models.PositiveIntegerField(default=0, verbose_name='ترتیب نمایش')),
            ],
            options={'verbose_name': 'بخش قوانین و مقررات', 'verbose_name_plural': 'بخش‌های قوانین و مقررات', 'ordering': ['sort_order', 'id']},
        ),
        migrations.CreateModel(
            name='PolicyFAQ',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('question', models.CharField(max_length=300, verbose_name='سوال')),
                ('answer', models.TextField(verbose_name='پاسخ')),
                ('is_active', models.BooleanField(default=True, verbose_name='نمایش در سایت')),
                ('sort_order', models.PositiveIntegerField(default=0, verbose_name='ترتیب نمایش')),
            ],
            options={'verbose_name': 'سوال متداول', 'verbose_name_plural': 'سوالات متداول', 'ordering': ['sort_order', 'id']},
        ),
        migrations.CreateModel(
            name='PolicyClause',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('heading', models.CharField(blank=True, max_length=200, verbose_name='عنوان زیر‌بخش')),
                ('body', models.TextField(verbose_name='متن')),
                ('sort_order', models.PositiveIntegerField(default=0, verbose_name='ترتیب نمایش')),
                ('is_active', models.BooleanField(default=True, verbose_name='نمایش در سایت')),
                ('section', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='clauses', to='core.policysection', verbose_name='بخش')),
            ],
            options={'verbose_name': 'بند قانون', 'verbose_name_plural': 'بندهای قوانین', 'ordering': ['sort_order', 'id']},
        ),
        migrations.RunPython(seed_policies, migrations.RunPython.noop),
    ]
