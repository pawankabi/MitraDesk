import type { Language, LeadStatus } from '../types';

export interface Dictionary {
  appName: string;
  tagline: string;
  tabs: {
    retailers: string;
    add: string;
    leads: string;
    caller: string;
  };
  auth: {
    title: string;
    subtitle: string;
    signInGoogle: string;
    signingIn: string;
    feature1: string;
    feature2: string;
    feature3: string;
    signOut: string;
  };
  sync: {
    offlineBanner: string;
    pendingSync: string;
    synced: string;
    installApp: string;
    installIOS: string;
    iosTitle: string;
    iosStep1: string;
    iosStep2: string;
    close: string;
  };
  retailers: {
    heading: string;
    step1Company: string;
    allCompanies: string;
    step2Location: string;
    allLocations: string;
    step3Search: string;
    searchPlaceholder: string;
    statusAll: string;
    statusActive: string;
    statusInactive: string;
    totalShown: string;
    call: string;
    sms: string;
    whatsapp: string;
    edit: string;
    delete: string;
    deleteConfirm: string;
    cancel: string;
    exportCsv: string;
    exportVcf: string;
    emptyTitle: string;
    emptyDesc: string;
    emptyCta: string;
    loadDemo: string;
    noMatchTitle: string;
    noMatchDesc: string;
    clearFilters: string;
    altLabel: string;
    idLabel: string;
    pendingTag: string;
    markActive: string;
    markInactive: string;
  };
  addForm: {
    addHeading: string;
    editHeading: string;
    convertBanner: string;
    companyLabel: string;
    addCompanyPlaceholder: string;
    addCompanyBtn: string;
    locationLabel: string;
    locationPlaceholder: string;
    nameLabel: string;
    namePlaceholder: string;
    shopLabel: string;
    shopPlaceholder: string;
    retailerIdLabel: string;
    retailerIdPlaceholder: string;
    mobileLabel: string;
    mobilePlaceholder: string;
    altMobileLabel: string;
    altMobilePlaceholder: string;
    businessLabel: string;
    detailsLabel: string;
    detailsPlaceholder: string;
    statusLabel: string;
    saveBtn: string;
    updateBtn: string;
    convertSaveBtn: string;
    cancelEdit: string;
    saving: string;
    offlineHint: string;
    errRequired: string;
    errMobile: string;
    errAltMobile: string;
    savedToast: string;
    updatedToast: string;
    convertedToast: string;
  };
  leads: {
    heading: string;
    addLeadBtn: string;
    editLeadTitle: string;
    newLeadTitle: string;
    filterAll: string;
    filterDueToday: string;
    nameLabel: string;
    shopLabel: string;
    mobileLabel: string;
    locationLabel: string;
    companyLabel: string;
    statusLabel: string;
    followUpLabel: string;
    notesLabel: string;
    saveLead: string;
    convertBtn: string;
    convertedTag: string;
    dueTodayTag: string;
    overdueTag: string;
    emptyTitle: string;
    emptyDesc: string;
    searchPlaceholder: string;
    statuses: Record<LeadStatus, string>;
  };
  caller: {
    heading: string;
    lookupLabel: string;
    lookupPlaceholder: string;
    lookupHint: string;
    pwaNoteTitle: string;
    pwaNoteBody: string;
    exportVcfCta: string;
    matchedRetailer: string;
    matchedLead: string;
    unknownNumber: string;
    unknownDesc: string;
    addAsRetailer: string;
    addAsLead: string;
    openCard: string;
    logIncoming: string;
    historyHeading: string;
    filterAll: string;
    filterIncoming: string;
    filterOutgoing: string;
    incoming: string;
    outgoing: string;
    callNoteLabel: string;
    callNotePlaceholder: string;
    saveNote: string;
    noteSaved: string;
    callNow: string;
    previousCalls: string;
    noHistory: string;
    noHistoryDesc: string;
    callLoggedToast: string;
  };
}

const hi: Dictionary = {
  appName: 'MitraDesk',
  tagline: 'Spice Money व Fino डिस्ट्रीब्यूटर मैनेजर',
  tabs: {
    retailers: 'रिटेलर्स',
    add: 'नया जोड़ें',
    leads: 'लीड्स',
    caller: 'कॉलर ID',
  },
  auth: {
    title: 'MitraDesk में आपका स्वागत है',
    subtitle: 'अपने Spice Money और Fino Bank रिटेलर्स, लीड्स और कॉलर आईडी को ऑफलाइन व क्लाउड में सुरक्षित मैनेज करें।',
    signInGoogle: 'Google से लॉगिन करें',
    signingIn: 'लॉगिन हो रहा है...',
    feature1: 'कंपनी → जगह → नाम/ID से 2 सेकंड में रिटेलर खोजें और सीधे Call / SMS / WhatsApp करें',
    feature2: 'बिना इंटरनेट (Offline Mode) में डेटा सेव करें — नेटवर्क आते ही क्लाउड में ऑटो सिंक',
    feature3: 'बिना फोन में नंबर सेव किए ट्रूकॉलर-स्टाइल कॉलर आईडी लुकअप और कॉल हिस्ट्री',
    signOut: 'लॉगआउट',
  },
  sync: {
    offlineBanner: 'ऑफलाइन मोड चालू — लोकल डेटा उपयोग हो रहा है, नेटवर्क आते ही सिंक होगा',
    pendingSync: 'सिंक होना बाकी',
    synced: 'क्लाउड सिंक',
    installApp: 'ऐप इंस्टॉल करें',
    installIOS: 'iPhone पर इंस्टॉल',
    iosTitle: 'iPhone / iPad पर इंस्टॉल करें',
    iosStep1: '1. Safari में नीचे Share बटन दबाएँ।',
    iosStep2: '2. नीचे स्क्रॉल करें और "Add to Home Screen" चुनें।',
    close: 'बंद करें',
  },
  retailers: {
    heading: 'रिटेलर डायरेक्टरी',
    step1Company: '1. कंपनी चुनें',
    allCompanies: 'सभी कंपनियाँ',
    step2Location: '2. जगह (Location) चुनें',
    allLocations: 'सभी जगहें',
    step3Search: '3. नाम, दुकान, ID या नंबर सर्च करें',
    searchPlaceholder: 'रिटेलर का नाम, दुकान, ID या मोबाइल लिखें...',
    statusAll: 'सभी',
    statusActive: 'एक्टिव',
    statusInactive: 'इनएक्टिव',
    totalShown: 'रिटेलर मिले',
    call: 'कॉल',
    sms: 'SMS',
    whatsapp: 'WhatsApp',
    edit: 'एडिट',
    delete: 'डिलीट',
    deleteConfirm: 'क्या इस रिटेलर को हटाना है?',
    cancel: 'रद्द करें',
    exportCsv: 'Excel (CSV)',
    exportVcf: 'कॉन्टैक्ट्स (.vcf)',
    emptyTitle: 'अभी कोई रिटेलर सेव नहीं है',
    emptyDesc: 'अपने Spice Money या Fino Bank रिटेलर्स जोड़ें ताकि आप उन्हें जगह और ID से तुरंत खोज सकें।',
    emptyCta: 'पहला रिटेलर जोड़ें',
    loadDemo: 'सैंपल रिटेलर्स देखें',
    noMatchTitle: 'इस फ़िल्टर में कोई रिटेलर नहीं मिला',
    noMatchDesc: 'कंपनी, जगह या सर्च टेक्स्ट बदलकर दोबारा देखें।',
    clearFilters: 'फ़िल्टर हटाएँ',
    altLabel: 'अल्टरनेट',
    idLabel: 'ID',
    pendingTag: 'ऑफलाइन सेव (सिंक बाकी)',
    markActive: 'एक्टिव करें',
    markInactive: 'इनएक्टिव करें',
  },
  addForm: {
    addHeading: 'नया रिटेलर जोड़ें',
    editHeading: 'रिटेलर जानकारी बदलें',
    convertBanner: 'लीड को रिटेलर में बदला जा रहा है — डिटेल्स जाँचें और सेव करें',
    companyLabel: 'कंपनी का नाम *',
    addCompanyPlaceholder: 'नई कंपनी का नाम (जैसे PayNearby)',
    addCompanyBtn: 'जोड़ें',
    locationLabel: 'जगह / लोकेशन *',
    locationPlaceholder: 'गाँव, कस्बा या बाज़ार का नाम',
    nameLabel: 'रिटेलर का नाम *',
    namePlaceholder: 'पूरा नाम लिखें',
    shopLabel: 'दुकान का नाम',
    shopPlaceholder: 'जैसे: माँ दुर्गा ऑनलाइन सेंटर',
    retailerIdLabel: 'रिटेलर ID',
    retailerIdPlaceholder: 'जैसे: SDL12345 या FINO789',
    mobileLabel: 'मोबाइल नंबर *',
    mobilePlaceholder: '10 अंकों का मोबाइल नंबर',
    altMobileLabel: 'अल्टरनेट मोबाइल नंबर',
    altMobilePlaceholder: 'दूसरा नंबर (वैकल्पिक)',
    businessLabel: 'बिज़नेस / सेवाएँ',
    detailsLabel: 'अन्य डिटेल्स / नोट्स',
    detailsPlaceholder: 'दुकान का पता, लैंडमार्क, डिवाइस या ज़रूरी जानकारी...',
    statusLabel: 'स्टेटस',
    saveBtn: 'रिटेलर सेव करें',
    updateBtn: 'बदलाव सेव करें',
    convertSaveBtn: 'रिटेलर बनाएँ और सेव करें',
    cancelEdit: 'वापस जाएँ',
    saving: 'सेव हो रहा है...',
    offlineHint: 'इंटरनेट न होने पर भी डेटा सुरक्षित सेव होगा और नेटवर्क आते ही क्लाउड में सिंक हो जाएगा।',
    errRequired: 'कृपया कंपनी, जगह, नाम और मोबाइल नंबर भरें।',
    errMobile: 'सही 10 अंकों का मोबाइल नंबर डालें।',
    errAltMobile: 'अल्टरनेट नंबर कम से कम 10 अंकों का होना चाहिए।',
    savedToast: 'रिटेलर सफलतापूर्वक सेव हो गया!',
    updatedToast: 'रिटेलर जानकारी अपडेट हो गई!',
    convertedToast: 'लीड को सफलतापूर्वक रिटेलर में बदल दिया गया!',
  },
  leads: {
    heading: 'लीड मैनेजमेंट',
    addLeadBtn: 'नई लीड जोड़ें',
    editLeadTitle: 'लीड अपडेट करें',
    newLeadTitle: 'नया संभावित ग्राहक (Lead)',
    filterAll: 'सभी लीड्स',
    filterDueToday: 'आज के फॉलो-अप',
    nameLabel: 'ग्राहक का नाम *',
    shopLabel: 'दुकान / काम',
    mobileLabel: 'मोबाइल नंबर *',
    locationLabel: 'जगह / लोकेशन *',
    companyLabel: 'किस कंपनी में रुचि है *',
    statusLabel: 'लीड स्टेटस',
    followUpLabel: 'अगली फॉलो-अप तारीख',
    notesLabel: 'बातचीत / डॉक्यूमेंट नोट्स',
    saveLead: 'लीड सेव करें',
    convertBtn: 'रिटेलर बनाएँ',
    convertedTag: 'रिटेलर बन चुके',
    dueTodayTag: 'आज फॉलो-अप',
    overdueTag: 'फॉलो-अप बाकी',
    emptyTitle: 'अभी कोई लीड नहीं है',
    emptyDesc: 'नए संभावित दुकानदारों की जानकारी यहाँ सेव करें और समय पर फॉलो-अप करें।',
    searchPlaceholder: 'लीड का नाम, जगह या नंबर खोजें...',
    statuses: {
      new: 'नई लीड',
      follow_up: 'फॉलो-अप',
      docs_pending: 'डॉक्यूमेंट बाकी',
      converted: 'रिटेलर बने',
      not_interested: 'रुचि नहीं',
    },
  },
  caller: {
    heading: 'कॉलर आईडी और कॉल हिस्ट्री',
    lookupLabel: 'तुरंत नंबर पहचानें (ट्रूकॉलर-स्टाइल लुकअप)',
    lookupPlaceholder: 'आने वाला या अनजान 10-अंकीय नंबर डालें या पेस्ट करें...',
    lookupHint: 'बिना फोन में नंबर सेव किए जानें कौन फोन कर रहा है — नाम, दुकान, कंपनी और जगह तुरंत देखें।',
    pwaNoteTitle: 'फोन डायलर पर भी नाम देखने का विकल्प',
    pwaNoteBody: 'वेब ऐप होने के कारण फोन के असली कॉल स्क्रीन पर अपने-आप पॉपअप नहीं खुलता। ऊपर नंबर पेस्ट करके तुरंत पहचानें, या नीचे से 1-क्लिक कॉन्टैक्ट बैकअप (.vcf) डाउनलोड करें।',
    exportVcfCta: '.vcf डाउनलोड करें',
    matchedRetailer: 'सेव किया गया रिटेलर',
    matchedLead: 'संभावित लीड',
    unknownNumber: 'अनजान नंबर (डेटाबेस में नहीं)',
    unknownDesc: 'यह नंबर आपके रिटेलर्स या लीड्स में सेव नहीं है। आप इसे अभी जोड़ सकते हैं।',
    addAsRetailer: 'रिटेलर में जोड़ें',
    addAsLead: 'लीड में जोड़ें',
    openCard: 'पूरा कॉलर कार्ड देखें',
    logIncoming: 'इनकमिंग कॉल लॉग करें',
    historyHeading: 'कॉल हिस्ट्री',
    filterAll: 'सभी कॉल्स',
    filterIncoming: 'इनकमिंग',
    filterOutgoing: 'आउटगोइंग',
    incoming: 'इनकमिंग कॉल',
    outgoing: 'आउटगोइंग कॉल',
    callNoteLabel: 'बातचीत का नोट (वैकल्पिक)',
    callNotePlaceholder: 'क्या बात हुई? जैसे: कैश सेटलमेंट, नई डिवाइस, ID एक्टिवेशन...',
    saveNote: 'नोट सेव करें',
    noteSaved: 'कॉल नोट सेव हो गया',
    callNow: 'अभी कॉल करें',
    previousCalls: 'पिछली कॉल्स',
    noHistory: 'अभी कोई कॉल हिस्ट्री नहीं है',
    noHistoryDesc: 'जब आप किसी रिटेलर या लीड को कॉल करेंगे या इनकमिंग कॉल लॉग करेंगे, तो पूरा रिकॉर्ड यहाँ दिखेगा।',
    callLoggedToast: 'कॉल हिस्ट्री में लॉग हो गई',
  },
};

const en: Dictionary = {
  appName: 'MitraDesk',
  tagline: 'Spice Money & Fino Distributor CRM',
  tabs: {
    retailers: 'Retailers',
    add: 'Add New',
    leads: 'Leads',
    caller: 'Caller ID',
  },
  auth: {
    title: 'Welcome to MitraDesk',
    subtitle: 'Manage your Spice Money & Fino Bank retailers, leads, and Caller ID with offline mode and automatic cloud sync.',
    signInGoogle: 'Continue with Google',
    signingIn: 'Signing in...',
    feature1: 'Filter by Company -> Location -> Name or ID and directly Call, SMS, or WhatsApp',
    feature2: 'Works offline in field areas — saves locally and auto-syncs when online',
    feature3: 'Truecaller-style instant number lookup and call history without saving contacts on phone',
    signOut: 'Sign out',
  },
  sync: {
    offlineBanner: 'Offline Mode — Using cached data, changes will auto-sync when online',
    pendingSync: 'Pending sync',
    synced: 'Cloud synced',
    installApp: 'Install App',
    installIOS: 'Install on iOS',
    iosTitle: 'Install on iPhone / iPad',
    iosStep1: '1. Tap the Share button in Safari.',
    iosStep2: '2. Scroll down and tap "Add to Home Screen".',
    close: 'Close',
  },
  retailers: {
    heading: 'Retailer Directory',
    step1Company: '1. Select Company',
    allCompanies: 'All Companies',
    step2Location: '2. Select Location',
    allLocations: 'All Locations',
    step3Search: '3. Search Name, Shop, ID or Phone',
    searchPlaceholder: 'Type retailer name, shop, ID or mobile...',
    statusAll: 'All',
    statusActive: 'Active',
    statusInactive: 'Inactive',
    totalShown: 'retailers found',
    call: 'Call',
    sms: 'SMS',
    whatsapp: 'WhatsApp',
    edit: 'Edit',
    delete: 'Delete',
    deleteConfirm: 'Delete this retailer?',
    cancel: 'Cancel',
    exportCsv: 'Excel (CSV)',
    exportVcf: 'Contacts (.vcf)',
    emptyTitle: 'No retailers saved yet',
    emptyDesc: 'Add your Spice Money or Fino Bank retailers to search by company, location, or ID anytime.',
    emptyCta: 'Add First Retailer',
    loadDemo: 'Load Sample Retailers',
    noMatchTitle: 'No retailers match this filter',
    noMatchDesc: 'Try changing the company, location, or search term.',
    clearFilters: 'Clear Filters',
    altLabel: 'Alt',
    idLabel: 'ID',
    pendingTag: 'Saved offline (sync pending)',
    markActive: 'Mark Active',
    markInactive: 'Mark Inactive',
  },
  addForm: {
    addHeading: 'Add New Retailer',
    editHeading: 'Edit Retailer',
    convertBanner: 'Converting Lead to Retailer — review details and save',
    companyLabel: 'Company Name *',
    addCompanyPlaceholder: 'Add custom company (e.g. PayNearby)',
    addCompanyBtn: 'Add',
    locationLabel: 'Location / Area *',
    locationPlaceholder: 'Village, town, or market name',
    nameLabel: 'Retailer Name *',
    namePlaceholder: 'Full name',
    shopLabel: 'Shop Name',
    shopPlaceholder: 'e.g. Maa Durga Online Point',
    retailerIdLabel: 'Retailer ID',
    retailerIdPlaceholder: 'e.g. SDL12345 or FINO789',
    mobileLabel: 'Mobile Number *',
    mobilePlaceholder: '10-digit mobile number',
    altMobileLabel: 'Alternate Mobile Number',
    altMobilePlaceholder: 'Secondary number (optional)',
    businessLabel: 'Business / Services',
    detailsLabel: 'Details & Notes',
    detailsPlaceholder: 'Landmark, device info, settlement notes...',
    statusLabel: 'Status',
    saveBtn: 'Save Retailer',
    updateBtn: 'Save Changes',
    convertSaveBtn: 'Convert & Save Retailer',
    cancelEdit: 'Cancel',
    saving: 'Saving...',
    offlineHint: 'Works offline too — saves immediately to this device and syncs automatically when online.',
    errRequired: 'Please enter company, location, name, and mobile number.',
    errMobile: 'Please enter a valid 10-digit mobile number.',
    errAltMobile: 'Alternate mobile must be at least 10 digits.',
    savedToast: 'Retailer saved successfully!',
    updatedToast: 'Retailer updated!',
    convertedToast: 'Lead converted to retailer!',
  },
  leads: {
    heading: 'Lead Management',
    addLeadBtn: 'Add Lead',
    editLeadTitle: 'Update Lead',
    newLeadTitle: 'New Prospective Lead',
    filterAll: 'All Leads',
    filterDueToday: 'Due Today',
    nameLabel: 'Prospect Name *',
    shopLabel: 'Shop / Business',
    mobileLabel: 'Mobile Number *',
    locationLabel: 'Location / Area *',
    companyLabel: 'Interested Company *',
    statusLabel: 'Lead Status',
    followUpLabel: 'Next Follow-Up Date',
    notesLabel: 'Conversation / KYC Notes',
    saveLead: 'Save Lead',
    convertBtn: 'Convert to Retailer',
    convertedTag: 'Converted',
    dueTodayTag: 'Follow-up Today',
    overdueTag: 'Follow-up Overdue',
    emptyTitle: 'No leads yet',
    emptyDesc: 'Track prospective shopkeepers interested in Spice Money or Fino IDs and schedule follow-ups.',
    searchPlaceholder: 'Search lead name, location, or mobile...',
    statuses: {
      new: 'New',
      follow_up: 'Follow-Up',
      docs_pending: 'Docs Pending',
      converted: 'Converted',
      not_interested: 'Not Interested',
    },
  },
  caller: {
    heading: 'Caller ID & Call History',
    lookupLabel: 'Instant Number Lookup (Truecaller-Style)',
    lookupPlaceholder: 'Type or paste any 10-digit incoming number...',
    lookupHint: 'Identify saved retailers instantly — name, shop, company & location — without saving them in phone contacts.',
    pwaNoteTitle: 'Want caller name on native dialer too?',
    pwaNoteBody: 'Browser security prevents web apps from drawing automatic overlays over the native phone dialer. Paste numbers above for instant lookup, or export a 1-click contact pack (.vcf) anytime.',
    exportVcfCta: 'Download .vcf',
    matchedRetailer: 'Saved Retailer',
    matchedLead: 'Prospective Lead',
    unknownNumber: 'Unknown Number',
    unknownDesc: 'This number is not in your retailers or leads yet. Add them in one tap.',
    addAsRetailer: 'Add as Retailer',
    addAsLead: 'Add as Lead',
    openCard: 'Open Full Caller Card',
    logIncoming: 'Log Incoming Call',
    historyHeading: 'Call History',
    filterAll: 'All Calls',
    filterIncoming: 'Incoming',
    filterOutgoing: 'Outgoing',
    incoming: 'Incoming Call',
    outgoing: 'Outgoing Call',
    callNoteLabel: 'Call Outcome Note (optional)',
    callNotePlaceholder: 'Summary of call (e.g., AEPS issue, cash limit, new ID)...',
    saveNote: 'Save Note',
    noteSaved: 'Call note saved',
    callNow: 'Call Now',
    previousCalls: 'Previous Calls',
    noHistory: 'No call history yet',
    noHistoryDesc: 'Calls made from MitraDesk or logged incoming calls will appear here automatically.',
    callLoggedToast: 'Call logged to history',
  },
};

export const TRANSLATIONS: Record<Language, Dictionary> = { hi, en };
