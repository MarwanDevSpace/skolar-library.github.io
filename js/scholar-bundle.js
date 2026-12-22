/**
 * ============================================================================
 * SCHOLAR LIBRARY (مكتبة سكولار الأكاديمية) — MASTER SCRIPT BUNDLE
 * Zero-Dependency Standalone Architecture (GitHub Pages, localhost & file:///)
 * Modules:
 *  1. ScholarToast         — Accessible live-region micro-feedback
 *  2. ScholarRouter        — Hash + Query deep-link router, scroll-spy & progress
 *  3. ScholarI18n          — Bilingual Arabic (RTL) / English (LTR) engine
 *  4. ScholarMobileMenu    — Accessible responsive drawer controller
 *  5. ScholarMarquee       — Touch/hover-aware infinite services ticker
 *  6. ScholarReferral      — Canonical service studio, draft sync & live dossier
 *  7. ScholarFaq           — Deep-linkable CSS Grid accordion
 *  8. ScholarFloatingBar   — Safe-area quick action bar & scroll-to-top
 *  9. ScholarMotion        — Progressive IntersectionObserver reveals
 * 10. ScholarServices3D    — Enhanced Three.js rounded beveled cards, studio
 *                            PMREM reflections, font-ready textures, spring
 *                            physics, ResizeObserver & WebGL fallback
 * ============================================================================
 */

(() => {
  'use strict';

  const REDUCED_MOTION = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --------------------------------------------------------------------------
     1. ACCESSIBLE TOAST FEEDBACK
     -------------------------------------------------------------------------- */
  const ScholarToast = {
    timer: null,
    show(message, duration = 2400) {
      const el = document.getElementById('scholarToast');
      if (!el || !message) return;
      el.textContent = message;
      el.classList.add('is-visible');
      clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        el.classList.remove('is-visible');
      }, duration);
    }
  };

  /* --------------------------------------------------------------------------
     2. CLIENT-SIDE DEEP-LINK ROUTER, SCROLL-SPY & PROGRESS BAR
     Supports: #section, #order?service=sources, #faq?q=2, #hero?card=translation, ?lang=en
     -------------------------------------------------------------------------- */
  const ScholarRouter = {
    sections: ['hero', 'charter', 'services', 'features', 'about', 'order', 'faq'],
    activeSection: 'hero',
    isProgrammaticScroll: false,
    scrollTimer: null,
    rafPending: false,

    init() {
      this.bindLinks();
      this.bindScrollAndProgress();
      this.bindScrollSpy();

      window.addEventListener('hashchange', () => this.handleRouteFromLocation(true));
      window.addEventListener('popstate', () => this.handleRouteFromLocation(true));

      // Handle initial deep-link on load
      if (window.location.hash || window.location.search) {
        this.handleRouteFromLocation(false);
      } else {
        this.setActiveNav('hero');
      }
    },

    parseRoute(hashStr = window.location.hash, searchStr = window.location.search) {
      const cleanHash = (hashStr || '').replace(/^#/, '');
      const [rawSection, hashQuery = ''] = cleanHash.split('?');
      const params = new URLSearchParams(searchStr || '');
      const hashParams = new URLSearchParams(hashQuery);
      hashParams.forEach((v, k) => params.set(k, v));

      const section = this.sections.includes(rawSection) ? rawSection : '';
      return { section, params };
    },

    getNavOffset() {
      const header = document.getElementById('mainHeader');
      return header ? header.getBoundingClientRect().height + 24 : 88;
    },

    navigate(hashTarget, { push = true, smooth = true } = {}) {
      const { section, params } = this.parseRoute(hashTarget, '');
      const targetSection = section || 'hero';

      if (push) {
        const nextHash = hashTarget.startsWith('#') ? hashTarget : `#${hashTarget}`;
        if (window.location.hash !== nextHash) {
          try {
            window.history.pushState({ section: targetSection }, '', nextHash);
          } catch (_) {
            window.location.hash = nextHash;
          }
        }
      }

      this.applyRouteParams(targetSection, params);
      this.scrollToSection(targetSection, smooth);
      this.setActiveNav(targetSection);
    },

    handleRouteFromLocation(smooth = true) {
      const { section, params } = this.parseRoute(window.location.hash, window.location.search);

      const langParam = params.get('lang');
      if ((langParam === 'ar' || langParam === 'en') && langParam !== ScholarI18n.currentLang) {
        ScholarI18n.applyLanguage(langParam, { persist: true });
      }

      if (section) {
        this.applyRouteParams(section, params);
        this.scrollToSection(section, smooth);
        this.setActiveNav(section);
      } else if (params.get('service')) {
        this.applyRouteParams('order', params);
      }
    },

    applyRouteParams(section, params) {
      // Service deep-link -> pre-select in Order Studio
      const serviceParam = params.get('service');
      if (serviceParam && ScholarReferral.setService) {
        const mapped = ScholarReferral.normalizeServiceKey(serviceParam);
        ScholarReferral.setService(mapped, { announce: true });

        const orderCard = document.getElementById('orderCardContainer');
        if (orderCard) {
          orderCard.classList.remove('is-route-focused');
          void orderCard.offsetWidth;
          orderCard.classList.add('is-route-focused');
        }
      }

      // 3D Stage card deep-link
      const cardParam = params.get('card');
      if (cardParam && ScholarServices3D.setActiveById) {
        ScholarServices3D.setActiveById(cardParam);
      }

      // FAQ question deep-link (#faq?q=1..5)
      const faqParam = params.get('q');
      if (section === 'faq' && faqParam && ScholarFaq.openByIndex) {
        const qNum = parseInt(faqParam, 10);
        if (!Number.isNaN(qNum)) {
          ScholarFaq.openByIndex(qNum);
        }
      }
    },

    scrollToSection(sectionId, smooth = true) {
      const target = document.getElementById(sectionId);
      if (!target) return;

      this.isProgrammaticScroll = true;
      clearTimeout(this.scrollTimer);

      const top = sectionId === 'hero'
        ? 0
        : Math.max(0, target.getBoundingClientRect().top + window.scrollY - this.getNavOffset());

      window.scrollTo({
        top,
        behavior: smooth && !REDUCED_MOTION() ? 'smooth' : 'auto'
      });

      const releaseLock = () => {
        clearTimeout(this.scrollTimer);
        this.isProgrammaticScroll = false;
      };

      if ('onscrollend' in window) {
        window.addEventListener('scrollend', releaseLock, { once: true });
      }
      this.scrollTimer = setTimeout(releaseLock, 1200);
    },

    setActiveNav(sectionId) {
      if (!sectionId) return;
      this.activeSection = sectionId;

      document.querySelectorAll('[data-route]').forEach(link => {
        const isMatch = link.getAttribute('data-route') === sectionId && sectionId !== 'hero';
        link.classList.toggle('is-active', isMatch);
        if (isMatch) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    },

    bindLinks() {
      document.addEventListener('click', (e) => {
        const anchor = e.target.closest('a[href^="#"]');
        if (!anchor) return;

        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;

        // Skip link should work natively for keyboard focus
        if (anchor.classList.contains('scholar-skip-link')) return;

        const { section } = this.parseRoute(href, '');
        if (!section) return;

        e.preventDefault();
        ScholarMobileMenu.closeDrawer();
        this.navigate(href, { push: true, smooth: true });
      });
    },

    bindScrollAndProgress() {
      const header = document.getElementById('mainHeader');
      const progressBar = document.getElementById('scrollProgressBar');
      const floatingBar = document.getElementById('floatingQuickBar');

      const updateOnScroll = () => {
        this.rafPending = false;
        const scrollY = window.scrollY || window.pageYOffset || 0;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, scrollY / maxScroll));

        if (progressBar) {
          progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
        }
        if (header) {
          header.classList.toggle('is-scrolled', scrollY > 36);
        }
        if (floatingBar) {
          floatingBar.classList.toggle('is-visible', scrollY > 340);
        }
      };

      window.addEventListener('scroll', () => {
        if (!this.rafPending) {
          this.rafPending = true;
          requestAnimationFrame(updateOnScroll);
        }
      }, { passive: true });

      updateOnScroll();
    },

    bindScrollSpy() {
      if (!('IntersectionObserver' in window)) return;

      const sectionEls = this.sections
        .map(id => document.getElementById(id))
        .filter(Boolean);

      const ratios = new Map();

      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        });

        if (this.isProgrammaticScroll) return;

        let bestId = this.activeSection;
        let bestScore = 0;
        ratios.forEach((ratio, id) => {
          if (ratio > bestScore) {
            bestScore = ratio;
            bestId = id;
          }
        });

        if (window.scrollY < 120) {
          bestId = 'hero';
        }

        if (bestId && bestId !== this.activeSection) {
          this.setActiveNav(bestId);
          // Sync URL hash passively without stripping query params on same section
          try {
            const currentBase = window.location.hash.split('?')[0].replace(/^#/, '');
            if (currentBase !== bestId && !(bestId === 'hero' && !window.location.hash)) {
              const nextUrl = bestId === 'hero' ? `${window.location.pathname}${window.location.search}` : `#${bestId}`;
              window.history.replaceState({ section: bestId }, '', nextUrl);
            }
          } catch (_) {
            // Safe fallback on restricted file:// origins
          }
        }
      }, {
        rootMargin: '-22% 0px -48% 0px',
        threshold: [0, 0.15, 0.35, 0.6]
      });

      sectionEls.forEach(el => observer.observe(el));
    }
  };

  /* --------------------------------------------------------------------------
     3. BILINGUAL TRANSLATION DICTIONARY & I18N ENGINE
     -------------------------------------------------------------------------- */
  const ScholarI18n = {
    currentLang: 'ar',

    translations: {
      ar: {
        page_title: 'مكتبة سكولار الأكاديمية | إعداد وتنسيق البحوث والرسائل المكتوبة وجمع المصادر والترجمة',
        meta_desc: 'مكتبة سكولار الأكاديمية لإعداد وتنسيق بحوث تخرج البكالوريوس ورسائل الماجستير المكتوبة، جمع المصادر لجميع التخصصات، وترجمة المستندات والأبحاث بدقة عالية وسرعة تسليم وفق دليل الجامعات المعتمد.',
        skip_content: 'تخطي إلى المحتوى الرئيسي',
        nav_charter: 'ميثاق الأمانة',
        nav_about: 'من نحن',
        nav_services: 'خدماتنا',
        nav_guarantees: 'ضمانات العمل',
        nav_order: 'تحويل طلبك',
        nav_faq: 'الأسئلة الشائعة',
        nav_cta: 'تحويل طلب سريع',
        lang_btn_title: 'التبديل إلى English',
        hero_title_1: 'مكتبة سكولار',
        hero_title_2: 'الأكاديمية',
        hero_sub: 'فريق متخصص في إعداد وتنسيق بحوث تخرج البكالوريوس ورسائل الماجستير المكتوبة، جمع وتوثيق المصادر لجميع التخصصات، وترجمة المستندات والأبحاث العلمية بدقة عالية وسرعة تسليم متميزة وفق دليل الجامعات المعتمد مع متابعة مستمرة لكافة الملاحظات.',
        hero_btn_order: 'تحويل طلبك مباشرة إلى واتساب',
        hero_btn_about: 'ميثاق الأمانة وضماناتنا',
        trust_iraq: 'دليل الجامعات المعتمد',
        trust_speed: 'تسليم سريع ومتابعة مستمرة',
        trust_docs: 'صيغتي Word و PDF معاً',
        stage_request_btn: 'اطلب هذه الخدمة',
        stage_prev_aria: 'الخدمة السابقة',
        stage_next_aria: 'الخدمة التالية',
        hadith_label: 'من هدي النبوة الشريفة في تحريم انتحال الأعمال والزور',
        hadith_1: 'قال رسول الله ﷺ: «المُتَشَبِّعُ بِمَا لَمْ يُعْطَ كَلَابِسِ ثَوْبَيْ زُورٍ»',
        hadith_1_source: '(متفق عليه: رواه البخاري ومسلم)',
        hadith_2: 'وقال عليه الصلاة والسلام: «مَنْ غَشَّنَا فَلَيْسَ مِنَّا»',
        hadith_2_source: '(رواه مسلم)',
        charter_title: 'إعلان براءة الذمة: لا نعمل في البحوث الجاهزة إطلاقاً',
        charter_desc: 'انطلاقاً من النهي النبوي الصريح وحفاظاً على قدسية العلم وأمانته؛ نؤكد في <strong>مكتبة سكولار الأكاديمية</strong> أننا <strong>لا نعمل في البحوث والرسائل الجاهزة إطلاقاً ولا نبيعها ولا نشتريها</strong>، ولا ننتحل جهد الطالب. إنما ينحصر دورنا في إعداد وتنسيق الأعمال المكتوبة بيد الطالب، جمع وتوثيق المصادر لكافة التخصصات، والترجمة العلمية المتخصصة.',
        charter_p1_title: 'إعداد وتنسيق المكتوب',
        charter_p1_desc: 'تنسيق وتدقيق بحوث البكالوريوس ورسائل الماجستير المكتوبة بيد الطالب وضبط الهوامش والفهارس وفق دليل جامعته.',
        charter_p2_title: 'جمع وتوثيق المصادر',
        charter_p2_desc: 'جمع وتوثيق المصادر والمراجع الرصينة لجميع التخصصات وتوثيقها رسمياً بأنظمة التوثيق العالمية (APA / IEEE).',
        charter_p3_title: 'الترجمة الأكاديمية',
        charter_p3_desc: 'ترجمة علمية متخصصة ودقيقة لأي مستند أو بحث أو ملخص علمي مع الحفاظ الصارم على المصطلحات الأكاديمية.',
        services_title_bold: 'خدماتنا',
        services_desc: 'فريقنا مختص وسريع الاستجابة، يقدم دعماً عملياً وموثوقاً في إعداد وتنسيق بحوث ورسائل الباحث المكتوبة، جمع وتوثيق المصادر لجميع التخصصات، وترجمة المستندات والأبحاث العلمية بدقة عالية ومتابعة متواصلة.',
        mq_formatting_masters: '<span class="scholar-fw-bold">تنسيق</span> <span class="scholar-fw-thin">رسائل الماجستير</span>',
        mq_formatting_bachelor: '<span class="scholar-fw-bold">تنسيق</span> <span class="scholar-fw-thin">بحوث البكالوريوس</span>',
        mq_sources: '<span class="scholar-fw-bold">جمع</span> <span class="scholar-fw-thin">المصادر لجميع التخصصات</span>',
        mq_translation: '<span class="scholar-fw-bold">ترجمة</span> <span class="scholar-fw-thin">المستندات والأبحاث العلمية</span>',
        mq_proofreading: '<span class="scholar-fw-bold">تدقيق لغوي</span> <span class="scholar-fw-thin">وضبط الفهارس</span>',
        pw1_title: 'تنسيق البحوث والرسائل المكتوبة',
        pw1_desc: 'ضبط الهوامش، الخطوط المعتمدة، الفهارس الآلية، والجداول لبحوث البكالوريوس ورسائل الماجستير المكتوبة وفق دليل جامعتك بصيغتي Word و PDF.',
        pw_cta: 'تجهيز طلب التنسيق',
        pw2_title: 'جمع وتوثيق المصادر لجميع التخصصات',
        pw2_desc: 'استخراج أحدث الدراسات والأوراق العلمية المحكمة مع روابط DOI المعتمدة وفهرستها بدقة وفق أنظمة APA و IEEE و Harvard.',
        pw2_cta: 'طلب جمع المصادر',
        pw3_title: 'الترجمة الأكاديمية والتدقيق اللغوي',
        pw3_desc: 'ترجمة علمية رصينة للأبحاث والملخصات والمستندات الأكاديمية بعيداً عن الترجمة الحرفية، مع ضبط المصطلحات التخصصية بدقة عالية.',
        pw3_cta: 'طلب ترجمة علمية',
        guarantees_title_thin: 'ضمانات',
        guarantees_title_bold: 'العمل',
        guarantees_sub: 'نلتزم بأعلى معايير الإتقان الأكاديمي والسرعة العالية لتسليم أبحاث ورسائل رصينة جاهزة للمناقشة.',
        g1_title: 'تسليم بسرعة عالية',
        g1_sub: 'سرعة في الإنجاز والتسليم',
        g2_title: 'مراجعة مستمرة',
        g2_sub: 'تواصل منتظم وتعديلات مستمرة',
        g3_title: 'دقة وأمانة علمية',
        g3_sub: 'دقة في التنسيق والمراجعة والاستناد على المصادر والبحوث الموثوقة',
        about_badge: 'من نحن • About Us',
        about_heading_bold: 'فريق أكاديمي',
        about_heading_thin: 'متخصص ومتكامل',
        about_exact_statement: 'نحن فريق مختص في الخدمات الأكاديمية للجامعات والمعاهد؛ نختص في إعداد وتنسيق ومراجعة بحوث البكالوريوس ورسائل الماجستير المكتوبة، جمع وتوثيق المصادر لجميع التخصصات، والترجمة الأكاديمية التخصصية. نحن لا نعمل في البحوث الجاهزة إطلاقاً التزاماً بالأمانة العلمية وقول النبي ﷺ: «مَنْ غَشَّنَا فَلَيْسَ مِنَّا»، وما يميزنا السرعة العالية في التسليم ومتابعة الملاحظات.',
        word_desc: 'صيغة محررة بالكامل وقابلة للتعديل مع ضبط الهوامش وأنماط الخطوط المعتمدة لكلية الطالب.',
        pdf_desc: 'نسخة نهائية موثقة وجاهزة للطباعة والمناقشة الفورية مع ثبات الفهارس والجداول والمراجع.',
        docs_seal_text: 'تسليم بصيغتي Word و PDF معاً في كل عمل أكاديمي لضمان الراحة التامة للمناقشة والمراجعة',
        order_title_thin: 'تحويل',
        order_title_bold: 'طلبك مباشرة',
        order_desc: 'املأ المعلومات الأساسية أدناه وسيتم تحويل طلبك مباشرة إلى واتساب أو تليغرام المكتبة للتواصل الفوري مع المستشار الأكاديمي.',
        btn_reset_form: 'إعادة ضبط الحقول',
        progress_prefix: 'جاهزية البطاقة:',
        label_name: 'الاسم أو اللقب (اختياري)',
        ph_name: 'مثال: علي العراقي',
        label_degree: 'الخدمة الأكاديمية المطلوبة',
        chip_quick: 'اختيار سريع:',
        opt_master: 'إعداد وتنسيق رسائل الماجستير المكتوبة',
        opt_bachelor: 'إعداد وتنسيق بحوث البكالوريوس المكتوبة',
        opt_sources: 'جمع المصادر لجميع التخصصات',
        opt_translation: 'ترجمة أي مستند أو بحث علمي',
        opt_reports: 'تدقيق لغوي وتنسيق تقارير',
        opt_other: 'أخرى (استشارة أكاديمية مخصصة)',
        chip_master: 'رسائل ماجستير مكتوبة',
        chip_bachelor: 'بحوث بكالوريوس مكتوبة',
        chip_sources: 'جمع المصادر',
        chip_translation: 'ترجمة علمية',
        chip_reports: 'تدقيق وتنسيق',
        chip_other: 'أخرى',
        label_univ: 'الجامعة والكلية',
        ph_univ: 'اكتب اسم جامعتك وكليتك (مثال: جامعة بغداد / كلية الإدارة والاقتصاد)',
        label_topic: 'عنوان الدراسة أو تفاصيل المستند / فكرة البحث',
        ph_topic: 'اكتب هنا عنوان دراستك، فكرة المستند المطلوب تنسيقه، مجال المصادر، أو تفاصيل الترجمة بدقة...',
        label_notes: 'ملاحظات أو موعد التسليم ونظام التوثيق',
        ph_notes: 'مثال: موعد التسليم المطلوب، نظام التوثيق (APA/IEEE)، أو متطلبات خاصة...',
        preview_title: 'معاينة مباشرة لبطاقة التحويل الأكاديمي المجهزة للمستشار',
        meta_service_label: 'الخدمة المطلوبة',
        meta_univ_label: 'الجامعة والكلية',
        meta_student_label: 'اسم الباحث',
        meta_notes_label: 'الموعد والملاحظات',
        meta_topic_label: 'موضوع أو تفاصيل المستند المطلوب:',
        meta_payload_label: 'نص الإرسال التلقائي المجهز للمحادثة:',
        btn_copy: 'نسخ نص الرسالة',
        btn_copied: 'تم النسخ بنجاح',
        btn_send_wa: 'تحويل مباشر عبر WhatsApp',
        btn_send_tg: 'تحويل عبر Telegram (<bdi dir="ltr">@MarwanAIDev</bdi>)',
        order_notice: 'سيتم فتح المحادثة مباشرة مع مستشارك الأكاديمي مع رسالة منظمة بالبيانات أعلاه لمتابعة العمل فوراً.',
        toast_service_selected: 'تم تحديد الخدمة في بطاقة التحويل:',
        toast_copied: 'تم نسخ نص بطاقة التحويل بنجاح',
        toast_reset: 'تمت إعادة ضبط حقول الطلب',
        faq_badge: 'إجابات شافية ووضوح أكاديمي',
        faq_title_thin: 'الأسئلة',
        faq_title_bold: 'الشائعة',
        faq_desc: 'إجابات مباشرة عن أهم الأسئلة والضوابط التي تهم الباحثين وطلبة الدراسات العليا والأولية في الجامعات العراقية.',
        faq_q1: 'هل تعملون في بيع أو إعداد البحوث والرسائل الجاهزة؟',
        faq_a1: 'لا نعمل في البحوث الجاهزة نهائياً ولا نبيعها ولا نشتريها، التزاماً بأمانة البحث العلمي وامتثالاً للنهي النبوي الشريف: «المُتَشَبِّعُ بِمَا لَمْ يُعْطَ كَلَابِسِ ثَوْبَيْ زُورٍ» و«مَنْ غَشَّنَا فَلَيْسَ مِنَّا». يقتصر دورنا على الإعداد والتنسيق الشكلي لأعمال الطالب المكتوبة، جمع وتوثيق المصادر لكافة التخصصات، والترجمة العلمية المتخصصة.',
        faq_q2: 'هل تلتزمون بدليل كتابة الرسائل والأطاريح المعتمد في كليتي وجامعتي؟',
        faq_a2: 'نعم، التزاماً تاماً. نطبق هوامش الصفحات، قياسات الخطوط المعتمدة، ترقيم الأبواب والفصول، وأنظمة التوثيق الرسمية بدقة مطابقة لدليل جامعتك وكليتك دون أي خلل شكلي.',
        faq_q3: 'هل تشمل الخدمة مراجعة وتعديلات مستمرة بعد التسليم؟',
        faq_a3: 'نعم بالتأكيد، نقدم مراجعة وتعديلات مستمرة على العمل حتى بعد تسليمه لتطبيق كافة توجيهات الأستاذ المشرف وملاحظات القسم دون أي تأخير أو تعقيد.',
        faq_q4: 'ما هي نوعية الخدمات الأكاديمية المتاحة لديكم؟',
        faq_a4: 'نوفر إعداد وتنسيق رسائل الماجستير وبحوث البكالوريوس المكتوبة وفق دليل جامعتك، جمع وتوثيق المصادر والمراجع لكافة التخصصات بنظم التوثيق العالمية (APA / IEEE)، والترجمة الأكاديمية التخصصية للمستندات والأوراق العلمية، بالإضافة إلى التدقيق اللغوي وضبط الهوامش والفهارس.',
        faq_q5: 'كيف يتم التواصل والتعامل المالي في العراق؟',
        faq_a5: 'التواصل فوري ومباشر عبر تليغرام (<bdi dir="ltr">@MarwanAIDev</bdi>) أو عبر WhatsApp. والتعاملات المالية متوفرة بأقساط مرحلية ميسرة عبر المحافظ الإلكترونية أو الحوالات المحلية، بما يلائم جميع الطلبة والباحثين في كافة المحافظات العراقية.',
        footer_brand_title_thin: 'مكتبة سكولار',
        footer_brand_title_bold: 'الأكاديمية',
        footer_brand_sub: 'Scholar Academic Library • دعم بحوث التخرج والدراسات العليا في العراق',
        footer_rights: '© 2026 مكتبة سكولار الأكاديمية (Scholar Academic Library). جميع الحقوق محفوظة لطلبة وباحثي الجامعات العراقية.',
        footer_compliance: 'التزام كامل بضوابط وتعليمات وزارة التعليم العالي والبحث العلمي',
        footer_wa: 'تواصل واتساب',
        footer_tg: 'تليغرام: <bdi dir="ltr">@MarwanAIDev</bdi>',
        aria_header: 'شريط التنقل العلوي',
        aria_nav: 'التنقل الرئيسي',
        aria_brand: 'مكتبة سكولار الأكاديمية',
        aria_trust: 'معايير الاعتماد الأكاديمي',
        aria_stage: 'عرض ثلاثي الأبعاد تفاعلي لخدمات مكتبة سكولار الأكاديمية',
        aria_dock: 'التحكم ببطاقات الخدمات ثلاثية الأبعاد',
        aria_dots: 'اختيار الخدمة',
        aria_dot_0: 'إعداد وتنسيق البحوث والرسائل',
        aria_dot_1: 'جمع وتوثيق المصادر والمراجع',
        aria_dot_2: 'الترجمة الأكاديمية المتخصصة',
        aria_charter: 'ميثاق الأمانة والنزاهة الأكاديمية',
        aria_marquee: 'شريط خدماتنا الأكاديمية المتحرك',
        aria_chips: 'اختيار سريع للخدمة',
        aria_floating: 'أزرار التواصل السريع'
      },
      en: {
        page_title: 'Scholar Academic Library | Manuscript Formatting, Scholarly Sources & Academic Translation',
        meta_desc: 'Scholar Academic Library provides accredited manuscript formatting for student-written Bachelor & Master theses, peer-reviewed source curation across all disciplines, and precision scientific translation.',
        skip_content: 'Skip to main content',
        nav_charter: 'Integrity Pledge',
        nav_about: 'About Us',
        nav_services: 'Services',
        nav_guarantees: 'Guarantees',
        nav_order: 'Direct Referral',
        nav_faq: 'FAQ',
        nav_cta: 'Quick Referral',
        lang_btn_title: 'Switch to Arabic',
        hero_title_1: 'Scholar',
        hero_title_2: 'Academic Library',
        hero_sub: 'A specialized team dedicated to preparing and formatting written Bachelor research and Master theses, gathering peer-reviewed sources across all disciplines, and translating academic documents according to accredited university standards with continuous follow-up.',
        hero_btn_order: 'Transfer Request via WhatsApp',
        hero_btn_about: 'Integrity Charter & Guarantees',
        trust_iraq: 'Accredited University Manuals',
        trust_speed: 'Rapid Turnaround & Follow-up',
        trust_docs: 'Dual Word & PDF Delivery',
        stage_request_btn: 'Request Service',
        stage_prev_aria: 'Previous Service',
        stage_next_aria: 'Next Service',
        hadith_label: 'From Prophetic Teachings Condemning Fraud and False Attribution',
        hadith_1: 'The Prophet ﷺ said: "He who pretends to have what he has not been given is like one wearing two garments of falsehood."',
        hadith_1_source: '(Agreed upon: Bukhari & Muslim)',
        hadith_2: 'The Prophet ﷺ also said: "Whoever deceives us is not of us."',
        hadith_2_source: '(Narrated by Muslim)',
        charter_title: 'Declaration of Academic Integrity: Zero Ready-Made Researches',
        charter_desc: 'Grounding ourselves in genuine scholarly integrity and authentic Prophetic instruction, we at <strong>Scholar Academic Library</strong> firmly declare that we <strong>NEVER author, buy, or sell ready-made dissertations or pre-fabricated research</strong>. Our accredited atelier exclusively assists students with manuscript formatting of their own writing, peer-reviewed source curation, and precision scientific translation.',
        charter_p1_title: 'Manuscript Formatting',
        charter_p1_desc: 'Formatting and proofreading written Master theses and Bachelor research manuscripts, setting margins and indices per official manual.',
        charter_p2_title: 'Scholarly Sources',
        charter_p2_desc: 'Curating and referencing authentic peer-reviewed papers and indexed studies across all disciplines (APA / IEEE).',
        charter_p3_title: 'Academic Translation',
        charter_p3_desc: 'Specialized scientific translation for research papers, theses, and scholarly abstracts with strict terminological rigor.',
        services_title_bold: 'Services',
        services_desc: 'Our specialized, fast-response team provides dependable academic assistance focusing on formatting written manuscripts, curating peer-reviewed sources, and precision translation.',
        mq_formatting_masters: '<span class="scholar-fw-bold">Master\'s</span> <span class="scholar-fw-thin">Thesis Layout</span>',
        mq_formatting_bachelor: '<span class="scholar-fw-bold">Bachelor\'s</span> <span class="scholar-fw-thin">Research Layout</span>',
        mq_sources: '<span class="scholar-fw-bold">Sources</span> <span class="scholar-fw-thin">Across All Disciplines</span>',
        mq_translation: '<span class="scholar-fw-bold">Scientific</span> <span class="scholar-fw-thin">& Academic Translation</span>',
        mq_proofreading: '<span class="scholar-fw-bold">Proofreading</span> <span class="scholar-fw-thin">& Layout Indexing</span>',
        pw1_title: 'Written Research & Thesis Formatting',
        pw1_desc: 'Precision margins, approved typography, automated tables of contents, and tables for student-written Bachelor & Master manuscripts in both Word & PDF.',
        pw_cta: 'Prepare Formatting Request',
        pw2_title: 'Peer-Reviewed Source Curation',
        pw2_desc: 'Sourcing recent peer-reviewed journals and indexed studies with official DOI links formatted accurately in APA, IEEE, or Harvard styles.',
        pw2_cta: 'Request Source Curation',
        pw3_title: 'Academic Translation & Proofreading',
        pw3_desc: 'Human scholarly translation for research papers, abstracts, and documents preserving strict domain terminology with zero literal artifacts.',
        pw3_cta: 'Request Scientific Translation',
        guarantees_title_thin: 'Our Work',
        guarantees_title_bold: 'Guarantees',
        guarantees_sub: 'We adhere to rigorous academic standards and rapid execution to deliver defense-ready formatted manuscripts and verified references.',
        g1_title: 'High-Speed Delivery',
        g1_sub: 'Rapid execution and timely completion',
        g2_title: 'Continuous Revision',
        g2_sub: 'Regular communication and seamless supervisor edits',
        g3_title: 'Rigor & Integrity',
        g3_sub: 'Meticulous formatting grounded in authentic peer-reviewed sources',
        about_badge: 'About Us • Mission',
        about_heading_bold: 'Dedicated Academic',
        about_heading_thin: 'Team & Mentors',
        about_exact_statement: 'We are a specialized team in academic support for universities and institutes, dedicated to formatting, reviewing, and proofreading written Bachelor research and Master theses, gathering scholarly sources across all disciplines, and translating academic documents. We strictly do not engage in ready-made research sales adhering to the Prophetic teaching: "Whoever deceives us is not of us", and what distinguishes us is prompt delivery and attentive follow-up.',
        word_desc: 'Fully editable format with custom margins, typography, and citation styles tailored to your college manual.',
        pdf_desc: 'Print-ready, fixed-layout document ideal for immediate defense, preserving tables, charts, and indices.',
        docs_seal_text: 'Both Word and PDF formats are delivered together for every academic project for effortless review and defense',
        order_title_thin: 'Direct',
        order_title_bold: 'Project Referral',
        order_desc: 'Enter your project parameters to generate a pre-formatted, structured request sent directly to your consultant on WhatsApp or Telegram.',
        btn_reset_form: 'Reset Fields',
        progress_prefix: 'Dossier Readiness:',
        label_name: 'Researcher Name / Pseudonym (Optional)',
        ph_name: 'e.g. Ali Al-Iraqi',
        label_degree: 'Requested Academic Service',
        chip_quick: 'Quick Select:',
        opt_master: 'Written Master Thesis Formatting',
        opt_bachelor: 'Written Bachelor Research Formatting',
        opt_sources: 'Scholarly Sources Across All Disciplines',
        opt_translation: 'Scientific & Academic Translation',
        opt_reports: 'Proofreading & Reports Layout',
        opt_other: 'Other (Custom Academic Consultation)',
        chip_master: 'Master Theses',
        chip_bachelor: 'Bachelor Research',
        chip_sources: 'Sources Gathering',
        chip_translation: 'Academic Translation',
        chip_reports: 'Proofreading & Layout',
        chip_other: 'Other',
        label_univ: 'University & College',
        ph_univ: 'Enter your university and college (e.g. University of Baghdad / Business)',
        label_topic: 'Study Title or Document Details / Research Scope',
        ph_topic: 'Type your study title, document requirements, source discipline, or translation details...',
        label_notes: 'Notes, Deadline & Citation System',
        ph_notes: 'e.g. Deadline in 2 weeks, APA or IEEE citation system, or specific supervisor notes...',
        preview_title: 'Live Preview of Official Academic Dispatch Dossier',
        meta_service_label: 'Requested Service',
        meta_univ_label: 'University & College',
        meta_student_label: 'Researcher Name',
        meta_notes_label: 'Deadline & Notes',
        meta_topic_label: 'Study Title or Document Details:',
        meta_payload_label: 'Compiled Dispatch Payload for Instant Messaging:',
        btn_copy: 'Copy Message Text',
        btn_copied: 'Copied to Clipboard',
        btn_send_wa: 'Direct Transfer via WhatsApp',
        btn_send_tg: 'Direct Transfer via Telegram (@MarwanAIDev)',
        order_notice: 'The conversation will open directly with your academic consultant with the structured request above.',
        toast_service_selected: 'Service pre-selected in Dispatch Dossier:',
        toast_copied: 'Dispatch message copied to clipboard',
        toast_reset: 'Order fields have been reset',
        faq_badge: 'Academic Guidance & Clarity',
        faq_title_thin: 'Frequently Asked',
        faq_title_bold: 'Questions',
        faq_desc: 'Direct, clear answers regarding academic regulations, turnaround times, revisions, and coordination in Iraq.',
        faq_q1: 'Do you sell or author ready-made researches or theses?',
        faq_a1: 'We strictly do NOT engage in ready-made research sales or ghostwriting under any circumstances, adhering to academic research ethics and the Prophetic guidance: "He who pretends to have what he has not been given is like one wearing two garments of falsehood" and "Whoever deceives us is not of us". Our role is exclusively restricted to manuscript layout and proofreading of the student\'s own written work, curating verified peer-reviewed sources across all disciplines, and scientific translation.',
        faq_q2: 'Do you strictly follow the thesis manual and formatting guidelines approved by my university and college?',
        faq_a2: 'Yes, with 100% compliance. We rigorously format page margins, official university font sizes, chapter headings, and approved reference documentation styles matching your university and college guidelines without any discrepancy.',
        faq_q3: 'Does the service include continuous revisions and modifications after initial delivery?',
        faq_a3: 'Yes, absolutely. We provide comprehensive continuous revisions and edits on the work even after delivery to implement all directives from your supervising professor and departmental committee without delay.',
        faq_q4: 'What types of academic services are available?',
        faq_a4: 'We provide manuscript formatting and structural layout for written Master theses and Bachelor graduation research according to your university guide, gathering and cataloging peer-reviewed literature across all disciplines in international citation styles (APA / IEEE), specialized academic translation, and comprehensive linguistic proofreading.',
        faq_q5: 'How is coordination and financial payment handled in Iraq?',
        faq_a5: 'Communication is direct and immediate via Telegram (@MarwanAIDev) or WhatsApp. Financial transactions are available in convenient milestone installments through e-wallets or local bank transfers across all Iraqi governorates.',
        footer_brand_title_thin: 'Scholar',
        footer_brand_title_bold: 'Academic Library',
        footer_brand_sub: 'Scholar Academic Library • Undergraduate & Graduate Research Support',
        footer_rights: '© 2026 Scholar Academic Library. All rights reserved for Iraqi scholars and university students.',
        footer_compliance: 'Full compliance with institutional and higher education research standards',
        footer_wa: 'Contact via WhatsApp',
        footer_tg: 'Telegram: @MarwanAIDev',
        aria_header: 'Top Navigation Bar',
        aria_nav: 'Main Navigation',
        aria_brand: 'Scholar Academic Library Home',
        aria_trust: 'Academic Standards',
        aria_stage: 'Interactive 3D Stage of Scholar Academic Services',
        aria_dock: '3D Service Showcase Controls',
        aria_dots: 'Select Service Card',
        aria_dot_0: 'Research & Thesis Layout',
        aria_dot_1: 'Scholarly Sources Gathering',
        aria_dot_2: 'Scientific & Academic Translation',
        aria_charter: 'Academic Integrity Charter',
        aria_marquee: 'Academic Services Showcase Ticker',
        aria_chips: 'Quick Service Selection',
        aria_floating: 'Quick Contact Actions'
      }
    },

    init() {
      const urlParams = new URLSearchParams(window.location.search);
      const urlLang = urlParams.get('lang');
      let savedLang = null;
      try { savedLang = localStorage.getItem('scholar_lang'); } catch (_) {}

      if (urlLang === 'en' || urlLang === 'ar') {
        this.currentLang = urlLang;
      } else if (savedLang === 'en' || savedLang === 'ar') {
        this.currentLang = savedLang;
      }

      this.applyLanguage(this.currentLang, { persist: false });

      const btn = document.getElementById('btnLangToggle');
      if (btn) {
        btn.addEventListener('click', () => this.toggleLanguage());
      }
    },

    toggleLanguage() {
      const btn = document.getElementById('btnLangToggle');
      if (btn) {
        btn.classList.remove('ink-globe-spinning');
        void btn.offsetWidth;
        btn.classList.add('ink-globe-spinning');
        setTimeout(() => btn.classList.remove('ink-globe-spinning'), 700);
      }

      const nextLang = this.currentLang === 'ar' ? 'en' : 'ar';
      this.applyLanguage(nextLang, { persist: true });
    },

    t(key) {
      const dict = this.translations[this.currentLang] || this.translations.ar;
      return dict[key] !== undefined ? dict[key] : '';
    },

    applyLanguage(lang, { persist = true } = {}) {
      this.currentLang = lang;
      if (persist) {
        try { localStorage.setItem('scholar_lang', lang); } catch (_) {}
      }

      const t = this.translations[lang] || this.translations.ar;
      const isEn = lang === 'en';

      document.documentElement.setAttribute('lang', lang);
      document.documentElement.setAttribute('dir', isEn ? 'ltr' : 'rtl');
      document.body.classList.toggle('lang-en', isEn);
      document.body.classList.toggle('lang-ar', !isEn);

      if (t.page_title) document.title = t.page_title;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && t.meta_desc) metaDesc.setAttribute('content', t.meta_desc);

      // Swap bilingual logos safely with localized alt text
      const navLogo = document.getElementById('mainNavbarLogo');
      const footerLogo = document.getElementById('mainFooterLogo');
      const logoSrc = isEn ? 'logo-en.png' : 'logo-ar.png';
      const logoAlt = isEn ? 'Scholar Academic Library Logo' : 'شعار مكتبة سكولار الأكاديمية';

      [navLogo, footerLogo].forEach(img => {
        if (!img) return;
        img.alt = logoAlt;
        const currentFile = (img.getAttribute('src') || '').split('/').pop();
        if (currentFile === logoSrc) return;
        const probe = new Image();
        probe.onload = () => { img.src = logoSrc; };
        probe.src = logoSrc;
      });

      const langCode = document.getElementById('langToggleCode');
      const btnToggle = document.getElementById('btnLangToggle');
      if (langCode) langCode.textContent = isEn ? 'عربي' : 'EN';
      if (btnToggle) {
        btnToggle.title = t.lang_btn_title;
        btnToggle.setAttribute('aria-label', t.lang_btn_title);
      }

      // Apply translations to data-i18n elements
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        const val = t[key];
        if (val === undefined) return;
        if (val.includes('<span') || val.includes('<strong') || val.includes('<bdi') || val.includes('<br>')) {
          el.innerHTML = val;
        } else {
          el.textContent = val;
        }
      });

      // Apply translations to all data-i18n-aria landmarks and controls
      document.querySelectorAll('[data-i18n-aria]').forEach(el => {
        const key = el.getAttribute('data-i18n-aria');
        const val = t[key];
        if (val) el.setAttribute('aria-label', val);
      });

      // Placeholders
      const phMap = {
        refStudentName: t.ph_name,
        refUniversity: t.ph_univ,
        refTopic: t.ph_topic,
        refNotes: t.ph_notes
      };
      Object.entries(phMap).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el && val) el.placeholder = val;
      });

      // Dynamic ARIA & tooltip labels
      const ariaMap = [
        ['floatBtnTelegram', isEn ? 'Telegram Chat @MarwanAIDev' : 'محادثة تليغرام @MarwanAIDev'],
        ['floatBtnWhatsapp', isEn ? 'WhatsApp Chat' : 'محادثة واتساب'],
        ['btnScrollTop', isEn ? 'Back to top' : 'العودة لأعلى الصفحة'],
        ['btnMobileMenuToggle', isEn ? 'Menu' : 'القائمة']
      ];
      ariaMap.forEach(([id, label]) => {
        const el = document.getElementById(id);
        if (el && label) {
          el.setAttribute('aria-label', label);
          if (el.hasAttribute('title')) el.title = label;
        }
      });

      if (ScholarReferral.updateLivePreview) {
        ScholarReferral.updateLivePreview();
      }
      if (ScholarServices3D.updateLanguage) {
        ScholarServices3D.updateLanguage(lang);
      }
    }
  };

  /* --------------------------------------------------------------------------
     4. MOBILE DRAWER CONTROLLER
     -------------------------------------------------------------------------- */
  const ScholarMobileMenu = {
    init() {
      const toggleBtn = document.getElementById('btnMobileMenuToggle');
      const drawer = document.getElementById('mobileDrawer');
      if (!toggleBtn || !drawer) return;

      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (drawer.classList.contains('is-open')) {
          this.closeDrawer();
        } else {
          this.openDrawer();
        }
      });

      document.addEventListener('click', (e) => {
        if (drawer.classList.contains('is-open') && !drawer.contains(e.target) && !toggleBtn.contains(e.target)) {
          this.closeDrawer();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
          this.closeDrawer();
          toggleBtn.focus();
        }
      });
    },

    openDrawer() {
      const drawer = document.getElementById('mobileDrawer');
      const toggleBtn = document.getElementById('btnMobileMenuToggle');
      if (!drawer) return;
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
    },

    closeDrawer() {
      const drawer = document.getElementById('mobileDrawer');
      const toggleBtn = document.getElementById('btnMobileMenuToggle');
      if (!drawer) return;
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
    }
  };

  /* --------------------------------------------------------------------------
     5. INFINITE MARQUEE CONTROLLER (TOUCH & POINTER PAUSE)
     -------------------------------------------------------------------------- */
  const ScholarMarquee = {
    init() {
      const container = document.getElementById('servicesMarquee');
      if (!container) return;

      const pause = () => container.classList.add('is-slowed');
      const resume = () => container.classList.remove('is-slowed');

      container.addEventListener('mouseenter', pause);
      container.addEventListener('mouseleave', resume);
      container.addEventListener('touchstart', pause, { passive: true });
      container.addEventListener('touchend', resume, { passive: true });
      container.addEventListener('touchcancel', resume, { passive: true });
    }
  };

  /* --------------------------------------------------------------------------
     6. DIRECT REFERRAL STUDIO (CANONICAL SERVICES, DRAFT SYNC & LIVE DOSSIER)
     -------------------------------------------------------------------------- */
  const ScholarReferral = {
    DRAFT_KEY: 'scholar_order_draft_v2',
    validServices: ['master', 'bachelor', 'sources', 'translation', 'reports', 'other'],
    refCode: '',

    init() {
      this.initRefCode();
      this.restoreDraft();

      const btnWhatsapp = document.getElementById('btnSendWhatsapp');
      const btnTelegram = document.getElementById('btnSendTelegram');
      const btnCopyPreview = document.getElementById('btnCopyLivePreview');
      const btnReset = document.getElementById('btnResetOrderForm');
      const degSelect = document.getElementById('refDegree');

      if (btnWhatsapp) btnWhatsapp.addEventListener('click', () => this.send('whatsapp'));
      if (btnTelegram) btnTelegram.addEventListener('click', () => this.send('telegram'));
      if (btnCopyPreview) btnCopyPreview.addEventListener('click', () => this.copyPreview(btnCopyPreview));
      if (btnReset) btnReset.addEventListener('click', () => this.resetForm());

      const inputIds = ['refStudentName', 'refDegree', 'refUniversity', 'refTopic', 'refNotes'];
      inputIds.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', () => {
          this.saveDraft();
          this.updateLivePreview();
        });
        el.addEventListener('change', () => {
          if (id === 'refDegree') this.syncChips(el.value);
          this.saveDraft();
          this.updateLivePreview();
        });
      });

      // Quick-select chips bidirectional sync
      document.querySelectorAll('.ink-quick-chip[data-service]').forEach(chip => {
        chip.addEventListener('click', () => {
          this.setService(chip.dataset.service, { announce: false });
        });
      });

      if (degSelect) this.syncChips(degSelect.value);
      this.updateLivePreview();
    },

    initRefCode() {
      let stored = '';
      try { stored = sessionStorage.getItem('scholar_ref_code') || ''; } catch (_) {}
      if (!stored) {
        const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
        stored = `SCH-26-${rand}`;
        try { sessionStorage.setItem('scholar_ref_code', stored); } catch (_) {}
      }
      this.refCode = stored;
      const el = document.getElementById('dossierRefNum');
      if (el) el.textContent = stored;
    },

    normalizeServiceKey(raw) {
      const val = String(raw || '').toLowerCase().trim();
      if (val === 'formatting') return 'master';
      if (this.validServices.includes(val)) return val;
      return 'master';
    },

    setService(serviceKey, { announce = false } = {}) {
      const normalized = this.normalizeServiceKey(serviceKey);
      const degSelect = document.getElementById('refDegree');
      if (degSelect) degSelect.value = normalized;
      this.syncChips(normalized);
      this.saveDraft();
      this.updateLivePreview();

      if (announce && degSelect) {
        const label = degSelect.options[degSelect.selectedIndex]?.text || '';
        ScholarToast.show(`${ScholarI18n.t('toast_service_selected')} ${label}`);
      }
    },

    syncChips(activeKey) {
      document.querySelectorAll('.ink-quick-chip[data-service]').forEach(chip => {
        const match = chip.dataset.service === activeKey;
        chip.classList.toggle('is-active', match);
        chip.setAttribute('aria-pressed', match ? 'true' : 'false');
      });
    },

    saveDraft() {
      const draft = {
        studentName: document.getElementById('refStudentName')?.value || '',
        service: document.getElementById('refDegree')?.value || 'master',
        university: document.getElementById('refUniversity')?.value || '',
        topic: document.getElementById('refTopic')?.value || '',
        notes: document.getElementById('refNotes')?.value || ''
      };
      try { sessionStorage.setItem(this.DRAFT_KEY, JSON.stringify(draft)); } catch (_) {}
    },

    restoreDraft() {
      try {
        const raw = sessionStorage.getItem(this.DRAFT_KEY);
        if (!raw) return;
        const draft = JSON.parse(raw);
        if (draft.studentName) document.getElementById('refStudentName').value = draft.studentName;
        if (draft.service && this.validServices.includes(draft.service)) {
          document.getElementById('refDegree').value = draft.service;
        }
        if (draft.university) document.getElementById('refUniversity').value = draft.university;
        if (draft.topic) document.getElementById('refTopic').value = draft.topic;
        if (draft.notes) document.getElementById('refNotes').value = draft.notes;
      } catch (_) {}
    },

    resetForm() {
      ['refStudentName', 'refUniversity', 'refTopic', 'refNotes'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      const deg = document.getElementById('refDegree');
      if (deg) deg.value = 'master';
      this.syncChips('master');
      try { sessionStorage.removeItem(this.DRAFT_KEY); } catch (_) {}
      this.updateLivePreview();
      ScholarToast.show(ScholarI18n.t('toast_reset'));
    },

    getFormData() {
      const isEn = ScholarI18n.currentLang === 'en';
      const rawName = document.getElementById('refStudentName')?.value.trim() || '';
      const degEl = document.getElementById('refDegree');
      const degree = degEl ? degEl.options[degEl.selectedIndex]?.text : (isEn ? 'Written Master Thesis Formatting' : 'إعداد وتنسيق رسائل الماجستير المكتوبة');
      const rawUniv = document.getElementById('refUniversity')?.value.trim() || '';
      const rawTopic = document.getElementById('refTopic')?.value.trim() || '';
      const rawNotes = document.getElementById('refNotes')?.value.trim() || '';

      return {
        rawName,
        rawUniv,
        rawTopic,
        rawNotes,
        studentName: rawName || (isEn ? 'Respected Scholar' : 'باحث كريم'),
        degree,
        university: rawUniv || (isEn ? 'University / Faculty' : 'جامعة / كلية الطالب'),
        topic: rawTopic || (isEn ? 'Requesting manuscript formatting & scholarly sources' : 'طلب إعداد وتنسيق / استشارة أكاديمية ومصادر'),
        notes: rawNotes || (isEn ? 'According to Schedule' : 'وفق الجدول الزمني المطلوب')
      };
    },

    formatMessage(data) {
      const isEn = ScholarI18n.currentLang === 'en';
      if (isEn) {
        return (
          `Hello,\n` +
          `I would like to coordinate an academic service with Scholar Library (${this.refCode}):\n\n` +
          `• Requested Service: ${data.degree}\n` +
          `• University & Faculty: ${data.university}\n` +
          `• Researcher: ${data.studentName}\n` +
          `• Topic / Document Details: ${data.topic}\n` +
          `• Deadline & Notes: ${data.notes}\n\n` +
          `(Note: Adhering to academic integrity, services are strictly for manuscript layout of written work, verified sources & academic translation)\n` +
          `Please provide the workflow details and turnaround time. Thank you.`
        );
      }
      return (
        `السلام عليكم ورحمة الله وبركاته،\n` +
        `أود الاستفسار والتنسيق بخصوص خدمة أكاديمية لدى مكتبة سكولار (${this.refCode}):\n\n` +
        `• الخدمة المطلوبة: ${data.degree}\n` +
        `• الجامعة والكلية: ${data.university}\n` +
        `• اسم الباحث: ${data.studentName}\n` +
        `• تفاصيل الموضوع / المستند: ${data.topic}\n` +
        `• الموعد والملاحظات: ${data.notes}\n\n` +
        `(ملاحظة: العمل خاص بالأعمال المكتوبة وتنسيقها ومصادرها وترجمتها التزاماً بالأمانة العلمية)\n` +
        `يرجى موافاتي بالمسار والوقت المتاح للبدء. شكراً لكم.`
      );
    },

    updateProgress(data) {
      // Service is always selected (20%), plus 20% each for name, university, topic, notes
      let score = 20;
      if (data.rawName) score += 20;
      if (data.rawUniv) score += 20;
      if (data.rawTopic) score += 20;
      if (data.rawNotes) score += 20;

      const fill = document.getElementById('orderProgressFill');
      const label = document.getElementById('orderProgressLabel');
      if (fill) fill.style.width = `${score}%`;
      if (label) label.textContent = `${ScholarI18n.t('progress_prefix')} ${score}%`;
    },

    updateLivePreview() {
      const data = this.getFormData();
      this.updateProgress(data);

      const previewBox = document.getElementById('liveMessagePreview');
      if (previewBox) previewBox.textContent = this.formatMessage(data);

      const map = {
        dossierValService: data.degree,
        dossierValUniv: data.university,
        dossierValStudent: data.studentName,
        dossierValNotes: data.notes,
        dossierValTopic: data.topic
      };
      Object.entries(map).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      });
    },

    copyPreview(btn) {
      const msg = this.formatMessage(this.getFormData());
      const labelEl = document.getElementById('copyBtnLabel');

      const onSuccess = () => {
        btn.classList.add('is-copied');
        if (labelEl) labelEl.textContent = ScholarI18n.t('btn_copied');
        ScholarToast.show(ScholarI18n.t('toast_copied'));
        setTimeout(() => {
          btn.classList.remove('is-copied');
          if (labelEl) labelEl.textContent = ScholarI18n.t('btn_copy');
        }, 2200);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(onSuccess).catch(() => this.fallbackCopy(msg, onSuccess));
      } else {
        this.fallbackCopy(msg, onSuccess);
      }
    },

    fallbackCopy(text, cb) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        cb();
      } catch (_) {}
      ta.remove();
    },

    send(channel) {
      const msg = this.formatMessage(this.getFormData());
      const url = channel === 'whatsapp'
        ? `https://api.whatsapp.com/send?phone=9647500000000&text=${encodeURIComponent(msg)}`
        : `https://t.me/MarwanAIDev?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  /* --------------------------------------------------------------------------
     7. FAQ ACCORDION CONTROLLER (DEEP-LINKABLE)
     -------------------------------------------------------------------------- */
  const ScholarFaq = {
    init() {
      const items = document.querySelectorAll('.ink-faq-item');
      items.forEach(item => {
        const btn = item.querySelector('.ink-faq-question');
        if (!btn) return;
        btn.addEventListener('click', () => {
          const isOpen = item.classList.contains('is-open');
          this.closeAll();
          if (!isOpen) {
            item.classList.add('is-open');
            btn.setAttribute('aria-expanded', 'true');
          }
        });
      });
    },

    closeAll() {
      document.querySelectorAll('.ink-faq-item').forEach(item => {
        item.classList.remove('is-open');
        const btn = item.querySelector('.ink-faq-question');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
    },

    openByIndex(idx) {
      const target = document.getElementById(`faq-item-${idx}`);
      if (!target) return;
      this.closeAll();
      target.classList.add('is-open');
      const btn = target.querySelector('.ink-faq-question');
      if (btn) btn.setAttribute('aria-expanded', 'true');
    }
  };

  /* --------------------------------------------------------------------------
     8. FLOATING QUICK BAR SCROLL-TO-TOP
     -------------------------------------------------------------------------- */
  const ScholarFloatingBar = {
    init() {
      const scrollTopBtn = document.getElementById('btnScrollTop');
      if (scrollTopBtn) {
        scrollTopBtn.addEventListener('click', () => {
          ScholarRouter.navigate('#hero', { push: false, smooth: true });
        });
      }
    }
  };

  /* --------------------------------------------------------------------------
     9. PROGRESSIVE VIEWPORT-TRIGGERED MOTION REVEALS
     -------------------------------------------------------------------------- */
  const ScholarMotion = {
    init() {
      if (REDUCED_MOTION() || !('IntersectionObserver' in window)) return;

      const els = document.querySelectorAll('.scholar-stagger-item, .scholar-reveal-fast');
      if (!els.length) return;

      document.documentElement.classList.add('js-motion-ready');

      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

      els.forEach(el => observer.observe(el));

      // Safety fallback: reveal anything still pending if observer misses
      setTimeout(() => {
        els.forEach(el => {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 1.15) {
            el.classList.add('is-revealed');
          }
        });
      }, 600);
    }
  };

  /* --------------------------------------------------------------------------
     10. SCHOLAR SERVICES 3D EXPERIENCE (ENHANCED THREE.JS ENGINE)
         - True rounded-corner beveled metallic champagne-gold frames
         - Procedural studio PMREM environment reflections
         - Font-ready bilingual RTL/LTR canvas textures with auto-wrap + back crest
         - Frame-rate-independent exponential spring physics + live drag preview
         - Soft bokeh depth particles + architectural orbital ring
         - Aspect-aware ResizeObserver, strict GPU disposal, true rAF pause
         - Graceful HTML fallback when WebGL is unavailable
     -------------------------------------------------------------------------- */
  const ScholarServices3D = {
    canvas: null,
    container: null,
    scene: null,
    camera: null,
    renderer: null,
    envRT: null,
    cardGroup: null,
    cards: [],
    orbitalRing: null,
    particlesNear: null,
    particlesFar: null,
    pointerLight: null,
    animFrameId: null,
    clock: null,
    resizeObserver: null,
    isVisible: true,
    isTabActive: true,
    isWebGLActive: false,
    pointer: { x: 0, y: 0, targetX: 0, targetY: 0 },
    dragOffset: 0,
    dragTarget: 0,
    currentLang: 'ar',
    raycaster: null,
    mouseVec: null,
    hoveredIndex: -1,
    activeIndex: 1, // Sources in center stage by default
    disposables: [],

    services: [
      {
        id: 'formatting',
        orderKey: 'master',
        dockCtaAr: 'طلب التنسيق',
        dockCtaEn: 'Request Formatting',
        nameAr: 'إعداد وتنسيق البحوث والرسائل',
        nameEn: 'Research & Thesis Layout',
        subAr: 'لبحوث البكالوريوس ورسائل الماجستير المكتوبة',
        subEn: 'For Written Bachelor & Master Manuscripts',
        badgeAr: 'تنسيق شكلي • ضبط هوامش • تدقيق لغوي',
        badgeEn: 'Manuscript Layout • Margins • Proofreading',
        scopeAr: 'مواءمة تامة مع دليل كتابة الرسائل الجامعي المعتمد',
        scopeEn: 'Full Alignment with Official University Guidelines',
        statsAr: 'جاهزية كاملة بصيغتي Word و PDF للمناقشة',
        statsEn: 'Delivered in Word & PDF Ready for Review',
        charterAr: 'خدمة خاصة بالأعمال المكتوبة • لا بحوث جاهزة إطلاقاً',
        charterEn: 'Exclusively for Written Works • Zero Ghostwriting',
        tagAr: 'مواصفات الخدمة الأكاديمية • 01',
        tagEn: 'SERVICE SPECIFICATION • 01',
        primary: '#0D1C34',
        primaryDeep: '#081224',
        accent: '#10B981'
      },
      {
        id: 'sources',
        orderKey: 'sources',
        dockCtaAr: 'طلب المصادر',
        dockCtaEn: 'Request Sources',
        nameAr: 'جمع وتوثيق المصادر والمراجع',
        nameEn: 'Scholarly Sources Gathering',
        subAr: 'لكافة التخصصات والكليات الجامعية',
        subEn: 'Peer-Reviewed & Indexed Literature',
        badgeAr: 'فهرسة وتوثيق • DOI • أنظمة APA و IEEE',
        badgeEn: 'Indexing & Citation • DOI • APA & IEEE',
        scopeAr: 'استخراج وتوثيق أحدث الدراسات والمراجع الرصينة والمحكمة',
        scopeEn: 'Curating Verified Scholarly Papers Across Disciplines',
        statsAr: 'مصادر حديثة وموثقة بروابطها المعتمدة',
        statsEn: 'Up-to-Date Sources with Official DOI Links',
        charterAr: 'توثيق أكاديمي نزيه ومستند لقواعد البيانات العالمية',
        charterEn: 'Rigorous Citation Standards Indexed in Global DBs',
        tagAr: 'مواصفات الخدمة الأكاديمية • 02',
        tagEn: 'SERVICE SPECIFICATION • 02',
        primary: '#0A182C',
        primaryDeep: '#061020',
        accent: '#38BDF8'
      },
      {
        id: 'translation',
        orderKey: 'translation',
        dockCtaAr: 'طلب الترجمة',
        dockCtaEn: 'Request Translation',
        nameAr: 'الترجمة الأكاديمية المتخصصة',
        nameEn: 'Scientific & Academic Translation',
        subAr: 'للأوراق العلمية والملخصات والمستندات',
        subEn: 'Precision Academic & Paper Translation',
        badgeAr: 'دقة المصطلحات • صياغة لغوية رصينة',
        badgeEn: 'Terminological Rigor • Human Scholarly Tone',
        scopeAr: 'ترجمة متخصصة خالية تماماً من الركاكة والترجمة الآلية',
        scopeEn: 'Expert Translation for Research Papers & Abstracts',
        statsAr: 'تدقيق المصطلحات والمفاهيم العلمية التخصصية',
        statsEn: 'Strict Domain Terminology • Human Scholarly Review',
        charterAr: 'ترجمة بشرية احترافية تضمن سلامة المعنى العلمي',
        charterEn: 'Professional Human Translation Preserving Scholarly Rigor',
        tagAr: 'مواصفات الخدمة الأكاديمية • 03',
        tagEn: 'SERVICE SPECIFICATION • 03',
        primary: '#0A1A2D',
        primaryDeep: '#06111F',
        accent: '#C5A059'
      }
    ],

    init() {
      this.canvas = document.getElementById('scholarHeroCanvas3D');
      this.container = document.getElementById('scholarHeroCanvasWrap');
      if (!this.canvas || !this.container) return;

      this.currentLang = document.documentElement.getAttribute('lang') || 'ar';
      this.bindStageDock();

      if (typeof THREE === 'undefined') {
        setTimeout(() => this.init(), 100);
        return;
      }

      // Wait for web fonts (with quick timeout so stage initializes promptly)
      const fontGate = (document.fonts && document.fonts.ready)
        ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))])
        : Promise.resolve();

      fontGate.then(() => {
        try {
          this.clock = new THREE.Clock();
          this.raycaster = new THREE.Raycaster();
          this.mouseVec = new THREE.Vector2(-999, -999);

          this.setupScene();
          this.buildStudioEnvironment();
          this.createCards();
          this.createOrbitalRing();
          this.createParticles();
          this.bindEvents();
          this.isWebGLActive = true;
          this.syncDockUI();

          // Render first crisp frame immediately before revealing
          this.updateCardTransforms(1);
          this.renderer.render(this.scene, this.camera);
          this.startLoop();

          this.canvas.classList.add('is-ready');
          const sk = document.getElementById('scholarHeroSkeleton');
          if (sk) sk.classList.add('is-hidden');

          // Re-bake textures once all web fonts definitely settle
          if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
              if (this.isWebGLActive && this.cards.length > 0) {
                this.refreshCardTextures();
              }
            });
          }
        } catch (err) {
          console.warn('[ScholarServices3D] WebGL unavailable, switching to HTML showcase:', err);
          this.renderFallbackDeck();
        }
      });
    },

    setupScene() {
      const width = this.container.clientWidth || 560;
      const height = this.container.clientHeight || 460;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
      this.fitCameraToViewport(width, height);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setSize(width, height, false);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      if (THREE.sRGBEncoding) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.06;
      }

      // Studio Three-Point + Dynamic Specular Lighting
      const hemi = new THREE.HemisphereLight(0xeef4ff, 0x0a1322, 0.72);
      this.scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 0.82);
      keyLight.position.set(2.4, 5.2, 6.0);
      this.scene.add(keyLight);

      const sapphireFill = new THREE.PointLight(0x3b82f6, 0.55, 16);
      sapphireFill.position.set(-4.2, 1.5, 3.2);
      this.scene.add(sapphireFill);

      this.pointerLight = new THREE.PointLight(0xdfba73, 0.75, 10);
      this.pointerLight.position.set(0, 0.6, 3.4);
      this.scene.add(this.pointerLight);

      this.cardGroup = new THREE.Group();
      this.scene.add(this.cardGroup);
    },

    // Procedural studio reflections so metallic champagne-gold bevels truly gleam
    buildStudioEnvironment() {
      if (!THREE.PMREMGenerator || !this.renderer) return;
      try {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        pmrem.compileEquirectangularShader();

        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x091325);

        const panelGeo = new THREE.PlaneGeometry(8, 4);
        const topPanel = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xfff3d6 }));
        topPanel.position.set(0, 5, 2);
        topPanel.rotation.x = Math.PI / 2;
        envScene.add(topPanel);

        const leftPanel = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0x4a82dc }));
        leftPanel.position.set(-6, 0.5, 2);
        leftPanel.rotation.y = Math.PI / 2;
        envScene.add(leftPanel);

        const rightPanel = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xe6c278 }));
        rightPanel.position.set(6, -0.5, 2);
        rightPanel.rotation.y = -Math.PI / 2;
        envScene.add(rightPanel);

        this.envRT = pmrem.fromScene(envScene, 0.04);
        this.scene.environment = this.envRT.texture;

        panelGeo.dispose();
        topPanel.material.dispose();
        leftPanel.material.dispose();
        rightPanel.material.dispose();
        pmrem.dispose();
      } catch (_) {}
    },

    // Aspect-aware frustum fit so all 3 cards stay framed cleanly on any viewport
    fitCameraToViewport(width, height) {
      if (!this.camera || !width || !height) return;
      const aspect = width / height;
      const vFovRad = (this.camera.fov * Math.PI) / 180;

      // Required world-space bounding box of the 3-card fan
      const desiredHalfHeight = 2.02;
      const desiredHalfWidth = width < 480 ? 2.35 : 3.05;

      const distForHeight = desiredHalfHeight / Math.tan(vFovRad / 2);
      const hFovHalfTan = Math.tan(vFovRad / 2) * aspect;
      const distForWidth = desiredHalfWidth / Math.max(0.32, hFovHalfTan);

      const finalZ = Math.min(8.2, Math.max(4.75, Math.max(distForHeight, distForWidth)));
      this.camera.position.set(0, 0, finalZ);
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
    },

    createRoundedRectShape(width, height, radius) {
      const x = -width / 2;
      const y = -height / 2;
      const r = Math.min(radius, width / 2, height / 2);
      const shape = new THREE.Shape();
      shape.moveTo(x + r, y);
      shape.lineTo(x + width - r, y);
      shape.quadraticCurveTo(x + width, y, x + width, y + r);
      shape.lineTo(x + width, y + height - r);
      shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
      shape.lineTo(x + r, y + height);
      shape.quadraticCurveTo(x, y + height, x, y + height - r);
      shape.lineTo(x, y + r);
      shape.quadraticCurveTo(x, y, x + r, y);
      return shape;
    },

    createNormalizedFaceGeometry(width, height, radius) {
      const shape = this.createRoundedRectShape(width, height, radius);
      const geo = new THREE.ShapeGeometry(shape, 18);
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const u = (pos.getX(i) + width / 2) / width;
        const v = (pos.getY(i) + height / 2) / height;
        uv.setXY(i, u, v);
      }
      uv.needsUpdate = true;
      return geo;
    },

    drawRoundRectPath(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    },

    drawWrappedCenteredText(ctx, text, centerX, startY, maxWidth, lineHeight, maxLines = 2) {
      const words = String(text || '').split(/\s+/);
      const lines = [];
      let current = '';

      for (let i = 0; i < words.length; i++) {
        const test = current ? `${current} ${words[i]}` : words[i];
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = words[i];
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);

      const clipped = lines.slice(0, maxLines);
      const totalHeight = (clipped.length - 1) * lineHeight;
      let y = startY - totalHeight / 2;
      clipped.forEach(line => {
        ctx.fillText(line, centerX, y);
        y += lineHeight;
      });
    },

    createCardTexture(service, lang) {
      const w = 1024;
      const h = 1440;
      const isEn = lang === 'en';
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.direction = isEn ? 'ltr' : 'rtl';

      // 1. Noble Architectural Navy Surface with subtle top-lit editorial depth
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, service.primary);
      bgGrad.addColorStop(0.55, '#0B172C');
      bgGrad.addColorStop(1, service.primaryDeep || '#07101E');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle top satin reflection band
      const sheenGrad = ctx.createRadialGradient(w * 0.5, 160, 40, w * 0.5, 160, 620);
      sheenGrad.addColorStop(0, 'rgba(197, 160, 89, 0.11)');
      sheenGrad.addColorStop(0.5, 'rgba(43, 102, 204, 0.06)');
      sheenGrad.addColorStop(1, 'rgba(10, 19, 34, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Champagne Gold Double Architectural Frame
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#C5A059';
      this.drawRoundRectPath(ctx, 36, 36, w - 72, h - 72, 46);
      ctx.stroke();

      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(74, 130, 220, 0.35)';
      this.drawRoundRectPath(ctx, 54, 54, w - 108, h - 108, 36);
      ctx.stroke();

      // Corner Gold Rivets
      ctx.fillStyle = '#DFBA73';
      [
        [62, 62], [w - 62, 62], [62, h - 62], [w - 62, h - 62]
      ].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // 3. Top Header Pill
      this.drawRoundRectPath(ctx, 108, 82, w - 216, 56, 28);
      ctx.fillStyle = '#13233F';
      ctx.fill();
      ctx.strokeStyle = 'rgba(197, 160, 89, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 22px Alexandria, Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        isEn ? 'SCHOLAR ACADEMIC LIBRARY • OFFICIAL SERVICE' : 'مكتبة سكولار الأكاديمية • خدمة رسمية معتمدة',
        w / 2,
        111
      );

      // 4. Service Spec Index
      ctx.font = '700 21px Alexandria, Outfit, sans-serif';
      ctx.fillStyle = '#DFBA73';
      ctx.fillText(isEn ? service.tagEn : service.tagAr, w / 2, 182);

      // 5. Main Title & Subtitle (Auto-wrapped cleanly)
      ctx.fillStyle = '#FFFFFF';
      ctx.font = isEn ? '800 44px Outfit, Alexandria, sans-serif' : '800 46px Alexandria, sans-serif';
      this.drawWrappedCenteredText(ctx, isEn ? service.nameEn : service.nameAr, w / 2, 248, w - 170, 56, 2);

      ctx.fillStyle = '#F7E7B4';
      ctx.font = isEn ? '600 26px Outfit, sans-serif' : '600 28px "IBM Plex Sans Arabic", Alexandria, sans-serif';
      this.drawWrappedCenteredText(ctx, isEn ? service.subEn : service.subAr, w / 2, 318, w - 170, 38, 2);

      // 6. Hairline Divider with Center Ornament
      ctx.strokeStyle = 'rgba(197, 160, 89, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(110, 366);
      ctx.lineTo(474, 366);
      ctx.moveTo(550, 366);
      ctx.lineTo(w - 110, 366);
      ctx.stroke();

      ctx.font = '22px sans-serif';
      ctx.fillStyle = '#C5A059';
      ctx.fillText('✦', w / 2, 368);

      // 7. Highlight Pill
      this.drawRoundRectPath(ctx, 90, 400, w - 180, 66, 33);
      ctx.fillStyle = '#10203A';
      ctx.fill();
      ctx.strokeStyle = '#C5A059';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FEF08A';
      ctx.font = isEn ? '700 23px Outfit, sans-serif' : '700 25px Alexandria, sans-serif';
      ctx.fillText(isEn ? service.badgeEn : service.badgeAr, w / 2, 434);

      // 8. Three Bidi-Aware Specification Boxes
      const boxes = [
        {
          y: 498,
          barColor: '#C5A059',
          headingColor: '#DFBA73',
          heading: isEn ? 'ACADEMIC SCOPE & UNIVERSITY GUIDELINES' : 'نطاق العمل والمواءمة مع دليل الجامعة',
          body: isEn ? service.scopeEn : service.scopeAr
        },
        {
          y: 702,
          barColor: '#4A82DC',
          headingColor: '#7BB2FA',
          heading: isEn ? 'DELIVERABLES & FORMAT READINESS' : 'صيغ التسليم والجاهزية الفورية للمناقشة',
          body: isEn ? service.statsEn : service.statsAr
        },
        {
          y: 906,
          barColor: '#10B981',
          headingColor: '#34D399',
          heading: isEn ? 'SCIENTIFIC INTEGRITY & ETHICAL CHARTER' : 'ميثاق الأمانة والنزاهة العلمية',
          body: isEn ? service.charterEn : service.charterAr
        }
      ];

      boxes.forEach(box => {
        this.drawRoundRectPath(ctx, 90, box.y, w - 180, 174, 20);
        ctx.fillStyle = '#0D1A30';
        ctx.fill();
        ctx.strokeStyle = '#203B66';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Bidi-aware accent bar (Right edge in RTL Arabic, Left edge in LTR English)
        const barX = isEn ? 90 : (w - 98);
        ctx.fillStyle = box.barColor;
        this.drawRoundRectPath(ctx, barX, box.y, 8, 174, 4);
        ctx.fill();

        ctx.fillStyle = box.headingColor;
        ctx.font = isEn ? '700 21px Outfit, sans-serif' : '700 23px Alexandria, sans-serif';
        ctx.fillText(box.heading, w / 2, box.y + 50);

        ctx.fillStyle = '#F1F5F9';
        ctx.font = isEn ? '500 24px Outfit, sans-serif' : '500 25px "IBM Plex Sans Arabic", Alexandria, sans-serif';
        this.drawWrappedCenteredText(ctx, box.body, w / 2, box.y + 118, w - 240, 36, 2);
      });

      // 9. Bottom Verification Bar
      this.drawRoundRectPath(ctx, 90, 1112, w - 180, 134, 24);
      ctx.fillStyle = '#132440';
      ctx.fill();
      ctx.strokeStyle = 'rgba(197, 160, 89, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = isEn ? '700 24px Outfit, sans-serif' : '700 25px Alexandria, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(isEn ? 'RAPID TURNAROUND • HIGH PRECISION' : 'سرعة فائقة في الإنجاز • دقة أكاديمية متناهية', w / 2, 1160);

      ctx.font = isEn ? '500 21px Outfit, sans-serif' : '500 22px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillStyle = '#A8B8CE';
      ctx.fillText(isEn ? 'Continuous follow-up until official defense' : 'متابعة وتعديلات مستمرة حتى إقرار العمل والمناقشة', w / 2, 1208);

      // 10. Footer Micro-Seal
      ctx.font = '600 19px Outfit, Alexandria, sans-serif';
      ctx.fillStyle = '#C5A059';
      ctx.fillText(isEn ? 'CLICK CENTER CARD TO START REQUEST' : 'انقر على البطاقة المركزية لبدء طلبك مباشرة', w / 2, 1304);

      const texture = new THREE.CanvasTexture(canvas);
      if (THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      if (this.renderer && this.renderer.capabilities) {
        texture.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 16);
      }
      texture.needsUpdate = true;
      return texture;
    },

    createCardBackTexture() {
      const w = 512;
      const h = 720;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.fillStyle = '#081122';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#C5A059';
      ctx.lineWidth = 3;
      this.drawRoundRectPath(ctx, 24, 24, w - 48, h - 48, 28);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(197, 160, 89, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 108, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#C5A059';
      ctx.font = '700 32px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SCHOLAR', w / 2, h / 2 - 14);
      ctx.font = '600 16px Outfit, sans-serif';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText('ACADEMIC LIBRARY', w / 2, h / 2 + 24);

      const tex = new THREE.CanvasTexture(canvas);
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      return tex;
    },

    disposeCardResources() {
      this.disposables.forEach(item => {
        if (item && typeof item.dispose === 'function') item.dispose();
      });
      this.disposables = [];

      while (this.cardGroup && this.cardGroup.children.length > 0) {
        this.cardGroup.remove(this.cardGroup.children[0]);
      }
      this.cards = [];
    },

    createCards() {
      this.disposeCardResources();

      const cardW = 2.16;
      const cardH = 3.04;
      const cardR = 0.14;
      const depth = 0.044;

      // Beveled Rounded-Corner Metallic Champagne Gold Body
      const bodyShape = this.createRoundedRectShape(cardW, cardH, cardR);
      const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
        depth,
        bevelEnabled: true,
        bevelSegments: 4,
        steps: 1,
        bevelSize: 0.016,
        bevelThickness: 0.014
      });
      bodyGeo.translate(0, 0, -depth / 2);

      const faceGeo = this.createNormalizedFaceGeometry(cardW - 0.016, cardH - 0.016, cardR - 0.008);
      const goldRimMat = new THREE.MeshStandardMaterial({
        color: 0xc5a059,
        metalness: 0.92,
        roughness: 0.2
      });

      const backTex = this.createCardBackTexture();
      const backMat = new THREE.MeshStandardMaterial({
        map: backTex,
        metalness: 0.25,
        roughness: 0.45
      });

      this.disposables.push(bodyGeo, faceGeo, goldRimMat, backMat);
      if (backTex) this.disposables.push(backTex);

      this.services.forEach((service, idx) => {
        const cardContainer = new THREE.Group();

        const rimMesh = new THREE.Mesh(bodyGeo, goldRimMat);
        rimMesh.userData.cardIndex = idx;
        cardContainer.add(rimMesh);

        const frontTex = this.createCardTexture(service, this.currentLang);
        const frontMat = new THREE.MeshStandardMaterial({
          map: frontTex,
          metalness: 0.08,
          roughness: 0.42
        });
        if (frontTex) this.disposables.push(frontTex);
        this.disposables.push(frontMat);

        const frontMesh = new THREE.Mesh(faceGeo, frontMat);
        frontMesh.position.z = depth / 2 + 0.0155;
        frontMesh.userData.cardIndex = idx;
        cardContainer.add(frontMesh);

        const backMesh = new THREE.Mesh(faceGeo, backMat);
        backMesh.position.z = -(depth / 2 + 0.0155);
        backMesh.rotation.y = Math.PI;
        backMesh.userData.cardIndex = idx;
        cardContainer.add(backMesh);

        cardContainer.userData = {
          index: idx,
          serviceId: service.id,
          frontMat,
          targetPos: { x: 0, y: 0, z: 0 },
          targetRot: { x: 0, y: 0, z: 0 },
          targetScale: 1.0,
          phase: idx * 2.1
        };

        this.cardGroup.add(cardContainer);
        this.cards.push(cardContainer);
      });

      this.updateCardTargets();
      this.cards.forEach(card => {
        card.position.set(card.userData.targetPos.x, card.userData.targetPos.y, card.userData.targetPos.z);
        card.rotation.set(card.userData.targetRot.x, card.userData.targetRot.y, card.userData.targetRot.z);
        card.scale.setScalar(card.userData.targetScale);
      });
    },

    refreshCardTextures() {
      this.cards.forEach((card, idx) => {
        const mat = card.userData.frontMat;
        if (!mat) return;
        const oldTex = mat.map;
        const nextTex = this.createCardTexture(this.services[idx], this.currentLang);
        if (nextTex) {
          mat.map = nextTex;
          mat.needsUpdate = true;
          this.disposables.push(nextTex);
          if (oldTex && typeof oldTex.dispose === 'function') oldTex.dispose();
        }
      });
    },

    createOrbitalRing() {
      const ringGeo = new THREE.TorusGeometry(2.38, 0.01, 12, 96);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xc5a059,
        metalness: 0.9,
        roughness: 0.24,
        transparent: true,
        opacity: 0.34
      });
      this.orbitalRing = new THREE.Mesh(ringGeo, ringMat);
      this.orbitalRing.position.set(0, 0, -0.75);
      this.orbitalRing.rotation.x = Math.PI * 0.42;
      this.orbitalRing.rotation.y = 0.22;
      this.scene.add(this.orbitalRing);
    },

    createGlowSpriteTexture(innerColor, outerColor) {
      const size = 64;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
      g.addColorStop(0, innerColor);
      g.addColorStop(0.45, outerColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      return new THREE.CanvasTexture(c);
    },

    createParticles() {
      const makeLayer = (count, spreadX, spreadY, spreadZ, size, opacity, innerCol, outerCol) => {
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          positions[i * 3] = (Math.random() - 0.5) * spreadX;
          positions[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
          positions[i * 3 + 2] = (Math.random() - 0.5) * spreadZ - 0.5;
        }
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const sprite = this.createGlowSpriteTexture(innerCol, outerCol);
        const mat = new THREE.PointsMaterial({
          map: sprite,
          size,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        return new THREE.Points(geom, mat);
      };

      this.particlesNear = makeLayer(34, 7.5, 5.5, 3.2, 0.12, 0.65, 'rgba(247,231,180,0.95)', 'rgba(197,160,89,0.28)');
      this.particlesFar = makeLayer(44, 10, 7, 4.5, 0.09, 0.42, 'rgba(147,197,253,0.85)', 'rgba(43,102,204,0.22)');
      this.scene.add(this.particlesNear);
      this.scene.add(this.particlesFar);
    },

    updateCardTargets() {
      const active = this.activeIndex;
      const spreadX = (this.container && this.container.clientWidth < 460) ? 1.56 : 1.84;

      this.cards.forEach((card, idx) => {
        const u = card.userData;
        if (idx === active) {
          u.targetPos = { x: 0, y: 0.02, z: 0.68 };
          u.targetRot = { x: 0, y: 0, z: 0 };
          u.targetScale = 1.04;
        } else {
          let offset = idx - active;
          if (offset < -1) offset += 3;
          if (offset > 1) offset -= 3;

          if (offset < 0) {
            u.targetPos = { x: -spreadX, y: 0.08, z: -0.24 };
            u.targetRot = { x: 0.02, y: 0.34, z: 0.025 };
            u.targetScale = 0.86;
          } else {
            u.targetPos = { x: spreadX, y: -0.08, z: -0.24 };
            u.targetRot = { x: -0.02, y: -0.34, z: -0.025 };
            u.targetScale = 0.86;
          }
        }
      });
    },

    setActiveService(index) {
      const normalized = ((index % this.services.length) + this.services.length) % this.services.length;
      this.activeIndex = normalized;
      if (this.isWebGLActive) {
        this.updateCardTargets();
      } else {
        this.renderFallbackDeck();
      }
      this.syncDockUI();
    },

    setActiveById(serviceId) {
      const idx = this.services.findIndex(s => s.id === serviceId || s.orderKey === serviceId);
      if (idx >= 0) this.setActiveService(idx);
    },

    syncDockUI() {
      const activeService = this.services[this.activeIndex];
      document.querySelectorAll('.scholar-stage-dot[data-stage-index]').forEach(dot => {
        const match = parseInt(dot.dataset.stageIndex, 10) === this.activeIndex;
        dot.classList.toggle('is-active', match);
        dot.setAttribute('aria-pressed', match ? 'true' : 'false');
      });

      const dispatchBtn = document.getElementById('stageDispatchBtn');
      const dispatchLabel = document.getElementById('stageDispatchLabel');
      if (dispatchBtn && activeService) {
        dispatchBtn.setAttribute('href', `#order?service=${activeService.orderKey}`);
      }
      if (dispatchLabel && activeService) {
        dispatchLabel.textContent = this.currentLang === 'en'
          ? activeService.dockCtaEn
          : activeService.dockCtaAr;
      }
    },

    bindStageDock() {
      const prevBtn = document.getElementById('stagePrevBtn');
      const nextBtn = document.getElementById('stageNextBtn');

      if (prevBtn) prevBtn.addEventListener('click', () => this.setActiveService(this.activeIndex - 1));
      if (nextBtn) nextBtn.addEventListener('click', () => this.setActiveService(this.activeIndex + 1));

      document.querySelectorAll('.scholar-stage-dot[data-stage-index]').forEach(dot => {
        dot.addEventListener('click', () => {
          const idx = parseInt(dot.dataset.stageIndex, 10);
          if (!Number.isNaN(idx)) this.setActiveService(idx);
        });
      });

      // Keyboard navigation when 3D stage is focused
      this.container.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.setActiveService(this.activeIndex + (this.currentLang === 'ar' ? 1 : -1));
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.setActiveService(this.activeIndex + (this.currentLang === 'ar' ? -1 : 1));
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const svc = this.services[this.activeIndex];
          if (svc) ScholarRouter.navigate(`#order?service=${svc.orderKey}`);
        }
      });
    },

    bindEvents() {
      let isDragging = false;
      let startX = 0;
      let startY = 0;
      let deltaX = 0;
      let deltaY = 0;

      const onPointerDown = (e) => {
        isDragging = true;
        const pt = e.touches ? e.touches[0] : e;
        startX = pt.clientX;
        startY = pt.clientY;
        deltaX = 0;
        deltaY = 0;
      };

      const onPointerMove = (e) => {
        const rect = this.container.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const pt = e.touches ? e.touches[0] : e;
        this.pointer.targetX = ((pt.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.targetY = -(((pt.clientY - rect.top) / rect.height) * 2 - 1);
        this.mouseVec.x = this.pointer.targetX;
        this.mouseVec.y = this.pointer.targetY;

        if (isDragging) {
          deltaX = pt.clientX - startX;
          deltaY = pt.clientY - startY;
          this.dragTarget = Math.max(-0.42, Math.min(0.42, (deltaX / rect.width) * 0.85));
        }
      };

      const onPointerUp = () => {
        if (!isDragging) return;
        isDragging = false;
        this.dragTarget = 0;

        if (Math.abs(deltaX) > 38) {
          if (deltaX > 0) {
            this.setActiveService(this.activeIndex - 1);
          } else {
            this.setActiveService(this.activeIndex + 1);
          }
        } else if (Math.hypot(deltaX, deltaY) < 12) {
          // Raycast at pointer for crisp tap/click response
          this.updateHoverFromRaycaster();
          if (this.hoveredIndex >= 0) {
            if (this.hoveredIndex !== this.activeIndex) {
              this.setActiveService(this.hoveredIndex);
            } else {
              // Clicking active center card routes straight to Order Studio with that service!
              const svc = this.services[this.activeIndex];
              if (svc) ScholarRouter.navigate(`#order?service=${svc.orderKey}`);
            }
          }
        }
        deltaX = 0;
        deltaY = 0;
      };

      this.container.addEventListener('mousedown', onPointerDown);
      this.container.addEventListener('mousemove', onPointerMove, { passive: true });
      window.addEventListener('mouseup', onPointerUp);

      this.container.addEventListener('touchstart', onPointerDown, { passive: true });
      this.container.addEventListener('touchmove', onPointerMove, { passive: true });
      this.container.addEventListener('touchend', onPointerUp, { passive: true });

      this.container.addEventListener('mouseleave', () => {
        this.pointer.targetX = 0;
        this.pointer.targetY = 0;
        this.mouseVec.set(-999, -999);
        this.hoveredIndex = -1;
        this.container.style.cursor = 'grab';
      });

      // WebGL context loss resilience
      this.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.stopLoop();
      });
      this.canvas.addEventListener('webglcontextrestored', () => {
        this.refreshCardTextures();
        this.startLoop();
      });

      // Aspect-aware ResizeObserver
      const handleResize = () => {
        if (!this.container || !this.renderer || !this.camera) return;
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        if (!w || !h) return;
        this.fitCameraToViewport(w, h);
        this.updateCardTargets();
        this.renderer.setSize(w, h, false);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      };

      if ('ResizeObserver' in window) {
        this.resizeObserver = new ResizeObserver(handleResize);
        this.resizeObserver.observe(this.container);
      } else {
        window.addEventListener('resize', handleResize);
      }

      // True rAF pause when scrolled out of viewport or tab hidden
      if ('IntersectionObserver' in window) {
        const obs = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            this.isVisible = entry.isIntersecting;
            if (this.isVisible && this.isTabActive) {
              this.startLoop();
            } else {
              this.stopLoop();
            }
          });
        }, { threshold: 0.05 });
        obs.observe(this.container);
      }

      document.addEventListener('visibilitychange', () => {
        this.isTabActive = !document.hidden;
        if (this.isTabActive && this.isVisible) {
          if (this.clock) this.clock.getDelta();
          this.startLoop();
        } else {
          this.stopLoop();
        }
      });
    },

    updateHoverFromRaycaster() {
      if (!this.raycaster || !this.cards.length || this.mouseVec.x < -100) return;
      this.raycaster.setFromCamera(this.mouseVec, this.camera);
      const intersects = this.raycaster.intersectObjects(this.cards, true);
      if (intersects.length > 0 && intersects[0].object.userData.cardIndex !== undefined) {
        this.hoveredIndex = intersects[0].object.userData.cardIndex;
        this.container.style.cursor = 'pointer';
      } else {
        this.hoveredIndex = -1;
        this.container.style.cursor = 'grab';
      }
    },

    updateCardTransforms(damp) {
      const elapsed = this.clock ? this.clock.getElapsedTime() : 0;
      const motionMult = REDUCED_MOTION() ? 0 : 1;

      this.cards.forEach((card, idx) => {
        const u = card.userData;
        const isHovered = this.hoveredIndex === idx;
        const isActive = this.activeIndex === idx;

        const floatY = Math.sin(elapsed * 1.45 + u.phase) * (isActive ? 0.035 : 0.05) * motionMult;
        const floatZ = Math.cos(elapsed * 1.15 + u.phase) * (isActive ? 0.018 : 0.025) * motionMult;

        const goalX = u.targetPos.x + this.dragOffset * 1.25;
        const goalY = u.targetPos.y + floatY;
        const goalZ = u.targetPos.z + floatZ + (isHovered ? (isActive ? 0.08 : 0.24) : 0);
        const goalScale = isHovered ? u.targetScale * 1.028 : u.targetScale;

        card.position.x += (goalX - card.position.x) * damp;
        card.position.y += (goalY - card.position.y) * damp;
        card.position.z += (goalZ - card.position.z) * damp;

        card.rotation.x += (u.targetRot.x - card.rotation.x) * damp;
        card.rotation.y += ((u.targetRot.y + this.dragOffset * 0.45) - card.rotation.y) * damp;
        card.rotation.z += (u.targetRot.z - card.rotation.z) * damp;

        const nextScale = card.scale.x + (goalScale - card.scale.x) * damp;
        card.scale.setScalar(nextScale);
      });
    },

    startLoop() {
      if (this.animFrameId || !this.isWebGLActive) return;
      if (this.clock) this.clock.getDelta();
      const tick = () => {
        this.animFrameId = requestAnimationFrame(tick);
        this.renderFrame();
      };
      this.animFrameId = requestAnimationFrame(tick);
    },

    stopLoop() {
      if (this.animFrameId) {
        cancelAnimationFrame(this.animFrameId);
        this.animFrameId = null;
      }
    },

    renderFrame() {
      if (!this.renderer || !this.scene || !this.camera) return;

      const dt = Math.min(0.05, this.clock.getDelta() || 0.016);
      const elapsed = this.clock.getElapsedTime();
      const damp = 1 - Math.exp(-7.5 * dt);
      const ptrDamp = 1 - Math.exp(-4.2 * dt);

      this.pointer.x += (this.pointer.targetX - this.pointer.x) * ptrDamp;
      this.pointer.y += (this.pointer.targetY - this.pointer.y) * ptrDamp;
      this.dragOffset += (this.dragTarget - this.dragOffset) * damp;

      if (this.cardGroup) {
        const tiltMult = REDUCED_MOTION() ? 0.25 : 1;
        this.cardGroup.rotation.y = this.pointer.x * 0.2 * tiltMult;
        this.cardGroup.rotation.x = -this.pointer.y * 0.13 * tiltMult;
      }

      if (this.pointerLight) {
        this.pointerLight.position.x = this.pointer.x * 2.6;
        this.pointerLight.position.y = this.pointer.y * 1.8 + 0.5;
      }

      this.updateHoverFromRaycaster();
      this.updateCardTransforms(damp);

      if (this.orbitalRing && !REDUCED_MOTION()) {
        this.orbitalRing.rotation.z = elapsed * 0.16;
      }

      if (!REDUCED_MOTION()) {
        if (this.particlesNear) {
          this.particlesNear.rotation.y = elapsed * 0.022 + this.pointer.x * 0.06;
          this.particlesNear.rotation.x = elapsed * 0.01 - this.pointer.y * 0.04;
        }
        if (this.particlesFar) {
          this.particlesFar.rotation.y = -elapsed * 0.014;
        }
      }

      this.renderer.render(this.scene, this.camera);
    },

    updateLanguage(lang) {
      this.currentLang = lang;
      this.syncDockUI();
      if (this.isWebGLActive && this.cards.length > 0) {
        this.refreshCardTextures();
      } else if (!this.isWebGLActive && this.container && this.container.querySelector('.scholar-stage-fallback')) {
        this.renderFallbackDeck();
      }
    },

    renderFallbackDeck() {
      if (!this.container) return;
      const sk = document.getElementById('scholarHeroSkeleton');
      if (sk) sk.classList.add('is-hidden');
      if (this.canvas) this.canvas.style.display = 'none';

      const svc = this.services[this.activeIndex];
      const isEn = this.currentLang === 'en';
      let host = this.container.querySelector('.scholar-stage-fallback');
      if (!host) {
        host = document.createElement('div');
        host.className = 'scholar-stage-fallback';
        this.container.appendChild(host);
      }

      host.innerHTML = `
        <div class="scholar-fallback-card">
          <div class="scholar-fallback-tag">${isEn ? svc.tagEn : svc.tagAr}</div>
          <h3 class="scholar-fallback-title">${isEn ? svc.nameEn : svc.nameAr}</h3>
          <div class="scholar-fallback-sub">${isEn ? svc.subEn : svc.subAr}</div>
          <ul class="scholar-fallback-points">
            <li>${isEn ? svc.scopeEn : svc.scopeAr}</li>
            <li>${isEn ? svc.statsEn : svc.statsAr}</li>
            <li>${isEn ? svc.charterEn : svc.charterAr}</li>
          </ul>
        </div>
      `;
      this.syncDockUI();
    }
  };

  /* --------------------------------------------------------------------------
     11. BOOTSTRAP
     -------------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    ScholarI18n.init();
    ScholarMobileMenu.init();
    ScholarMarquee.init();
    ScholarReferral.init();
    ScholarFaq.init();
    ScholarFloatingBar.init();
    ScholarMotion.init();
    ScholarServices3D.init();
    ScholarRouter.init();
  });

})();
