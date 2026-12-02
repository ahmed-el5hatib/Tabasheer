/* Arabic UI (draft). Language is settings.lang ('ar' | 'en'); the first run follows the system language.
   Strings stay in English in the code. This file swaps exact matches for Arabic in text nodes, titles, placeholders and aria labels,
   and a MutationObserver keeps new menus and toasts translated. Unlisted strings stay English. Add more pairs to AR to extend it. */
(function () {
  const AR = {
    'Teaching calculators (subnet, CPU, logic)': 'حاسبات تعليمية (شبكات، معالج، منطق)',
    'Add slide frame (16:9)': 'إضافة إطار شريحة (16:9)', 'Slideshow: pan and zoom': 'عرض شرائح: تحريك وتكبير', 'Slideshow: fade': 'عرض شرائح: تلاشي', 'Slideshow: cut': 'عرض شرائح: قطع مباشر',
    'Export slides as PNG files': 'تصدير الشرائح كصور PNG',
    'Reveal step for selection...': 'خطوة ظهور للتحديد...', 'Auto-number selection left to right': 'ترقيم تلقائي من اليسار لليمين', 'Clear reveal steps of selection': 'مسح خطوات الظهور',
    'Paper editor (LaTeX)': 'محرر الأوراق (LaTeX)',
    'Open board file…': 'فتح ملف لوحة…', 'Present full screen': 'عرض بملء الشاشة', 'Export': 'تصدير', 'Collaborative cursors': 'مؤشرات التعاون',
    'Authors': 'المؤلفون', 'Format background': 'تنسيق الخلفية', 'Presenter mode (Ctrl+Shift+P)': 'وضع العرض (Ctrl+Shift+P)', 'Help': 'مساعدة',
    'Send feedback': 'إرسال ملاحظات', 'Check for updates': 'التحقق من التحديثات', 'About': 'حول', 'Privacy and security': 'الخصوصية والأمان',
    'Delete': 'حذف', 'Rename': 'إعادة تسمية', 'Duplicate': 'تكرار', 'Export as image (PNG)': 'تصدير كصورة (PNG)', 'Export as PDF': 'تصدير كملف PDF',
    'Save board as file…': 'حفظ اللوحة كملف…', 'Insert image…': 'إدراج صورة…', 'Insert document (PDF)…': 'إدراج مستند (PDF)…', 'Templates…': 'القوالب…',
    'Paste': 'لصق', 'Select all': 'تحديد الكل', 'Edit text': 'تعديل النص', 'Copy': 'نسخ', 'Bring to front': 'إحضار للأمام', 'Send to back': 'إرسال للخلف',
    'Alt text…': 'نص بديل…', 'Mouse wheel zooms': 'عجلة الفأرة تقوم بالتكبير', 'Check for updates at start': 'التحقق من التحديثات عند التشغيل',
    'Enhance inked shapes': 'تحسين الأشكال المرسومة', 'Input diagnostics (this session only)': 'تشخيص الإدخال (هذه الجلسة فقط)',
    'Record board and microphone': 'تسجيل اللوحة والميكروفون', 'Stop recording and save': 'إيقاف التسجيل وحفظه',
    'Light theme': 'سمة فاتحة', 'Dark theme': 'سمة داكنة', 'High contrast theme': 'سمة عالية التباين', 'Chalkboard theme': 'سمة السبورة',
    'Present now': 'اعرض الآن', 'Present': 'عرض', 'About Tabasheer': 'حول تباشير', 'Tabasheer': 'تباشير',
    'Code block…': 'كتلة كود…', 'Equation (LaTeX)…': 'معادلة (LaTeX)…', 'Code block': 'كتلة كود', 'Equation': 'معادلة', 'Equation (LaTeX)': 'معادلة (LaTeX)', 'Insert': 'إدراج', 'Plain text': 'نص عادي',
    'More fonts…': 'خطوط أخرى…', 'Fonts': 'الخطوط', 'Latin': 'لاتيني',
    'Snap to grid': 'المحاذاة إلى الشبكة',
    'Export…': 'تصدير…', 'Text to diagram (Mermaid)': 'نص إلى مخطط (Mermaid)', 'Panel labels (a) (b) (c)': 'ترقيم اللوحات (أ) (ب) (ج)', 'Diagram and protocol templates': 'قوالب المخططات والبروتوكولات', 'Devices and IT symbols': 'الأجهزة ورموز IT', 'Symbols': 'رموز', 'Math': 'رياضيات', 'Arrows': 'أسهم', 'Logic': 'منطق', 'Greek': 'يوناني', 'Arabic': 'عربي', 'Box': 'أشكال', 'Other': 'أخرى',
    'Home': 'الرئيسية', 'Board name': 'اسم اللوحة', 'Timer': 'المؤقت', 'Present full screen (F11)': 'عرض بملء الشاشة (F11)', 'Settings': 'الإعدادات',
    'Undo (Ctrl+Z)': 'تراجع (Ctrl+Z)', 'Redo (Ctrl+Y)': 'إعادة (Ctrl+Y)', 'Zoom out': 'تصغير', 'Zoom level': 'مستوى التكبير', 'Zoom in': 'تكبير',
    'Fit to Screen': 'ملاءمة الشاشة', 'Stop timer': 'إيقاف المؤقت', 'Add 1 min': 'إضافة دقيقة', 'Minus 1 min': 'طرح دقيقة', 'Close panel': 'إغلاق اللوحة',
    'Add Note Grid': 'إضافة شبكة ملاحظات', 'Custom color': 'لون مخصص', 'Close': 'إغلاق', 'Cancel': 'إلغاء', 'More': 'المزيد', 'More options': 'خيارات أخرى',
    'New comment': 'تعليق جديد', 'Duplicate (Ctrl+D)': 'تكرار (Ctrl+D)', 'Edit Alt text': 'تعديل النص البديل', 'Line color': 'لون الخط', 'Outline color': 'لون الإطار',
    'Font size': 'حجم الخط', 'Text style': 'نمط النص', 'Format text (bold)': 'تنسيق النص (غامق)', 'Post comment (Ctrl + Enter)': 'نشر التعليق (Ctrl + Enter)',
    'Recording. Click to stop': 'جارٍ التسجيل. اضغط للإيقاف', 'Choose a board and present it full screen': 'اختر لوحة واعرضها بملء الشاشة',
    'Search all templates': 'ابحث في كل القوالب', 'Size': 'الحجم', 'Back': 'رجوع', 'Eraser size': 'حجم الممحاة', 'Later': 'لاحقًا', 'ME': 'أنا', 'You': 'أنت',
    'New Whiteboard': 'لوحة جديدة', 'New': 'جديد', 'No templates match your search.': 'لا توجد قوالب مطابقة لبحثك.',
    'No templates yet. Saved templates stay on this computer.': 'لا توجد قوالب بعد. القوالب المحفوظة تبقى على هذا الجهاز.', 'Open': 'فتح',
    'Password required': 'كلمة المرور مطلوبة', 'Present a whiteboard': 'اعرض لوحة', 'Search results': 'نتائج البحث', 'Templates': 'القوالب',
    'Update available': 'يتوفر تحديث', 'Board file saved': 'تم حفظ ملف اللوحة', 'Board opened': 'تم فتح اللوحة', 'Checking for updates...': 'جارٍ التحقق من التحديثات...',
    'Could not check for updates.': 'تعذر التحقق من التحديثات.', 'Could not export the PDF': 'تعذر تصدير PDF', 'Exported PDF': 'تم تصدير PDF', 'Exported image': 'تم تصدير الصورة',
    'No shape recognised': 'لم يتم التعرف على شكل', 'Nothing to export yet': 'لا يوجد ما يمكن تصديره بعد', 'Nothing was recorded': 'لم يتم تسجيل شيء',
    'Recording is not available here': 'التسجيل غير متاح هنا', 'Recording saved': 'تم حفظ التسجيل', 'Recording started': 'بدأ التسجيل',
    'Select an ink stroke first': 'حدّد خطًا مرسومًا أولًا', 'Template saved': 'تم حفظ القالب',
    'Microphone not available: recording the board without sound': 'الميكروفون غير متاح: سيتم تسجيل اللوحة بدون صوت',
    'Presenter mode: L laser, S spotlight, Z zoom to a box, 0 fit board, Esc to leave': 'وضع العرض: L ليزر، S تسليط الضوء، Z تكبير منطقة، 0 ملاءمة، Esc للخروج'
  };
  const LANG_NAME = { ar: 'العربية', en: 'English' };
  const orig = new WeakMap(); let lang = 'en', busy = false;
  const tr = (s) => { const m = /^([\u2713\u2003\s]*)(.*?)(\s*)$/s.exec(s); const k = m[2]; return AR[k] ? m[1] + AR[k] + m[3] : null; };
  function node(n) {
    if (n.nodeType === 3) {
      if (!orig.has(n)) { const t = tr(n.nodeValue); if (t == null) return; orig.set(n, n.nodeValue); }
      if (lang === 'ar') { const o = orig.get(n); const t = tr(o); if (t != null && n.nodeValue !== t) n.nodeValue = t; } else if (orig.has(n) && n.nodeValue !== orig.get(n)) n.nodeValue = orig.get(n);
    } else if (n.nodeType === 1) {
      for (const a of ['title', 'placeholder', 'aria-label']) {
        const v = n.getAttribute(a); if (v == null) continue; const key = '_o_' + a;
        if (!n[key]) { if (tr(v) == null) continue; n[key] = v; }
        const want = lang === 'ar' ? (tr(n[key]) || n[key]) : n[key]; if (v !== want) n.setAttribute(a, want);
      }
      for (const c of n.childNodes) node(c);
    }
  }
  function pass() { if (busy) return; busy = true; try { node(document.body); } finally { busy = false; } }
  function set(l) {
    lang = l === 'ar' ? 'ar' : 'en'; const d = document.documentElement; d.lang = lang; d.dir = lang === 'ar' ? 'rtl' : 'ltr'; pass();
  }
  new MutationObserver((ms) => { if (busy) return; busy = true; try { for (const m of ms) { if (m.type === 'characterData') node(m.target); else if (m.type === 'attributes') node(m.target); else m.addedNodes.forEach(node); } } finally { busy = false; } })
    .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label'] });
  window.WB_I18N = { set, get: () => lang, name: (l) => LANG_NAME[l], other: () => (lang === 'ar' ? 'en' : 'ar'), initial: (saved) => saved || ((navigator.language || '').toLowerCase().startsWith('ar') ? 'ar' : 'en') };
})();
