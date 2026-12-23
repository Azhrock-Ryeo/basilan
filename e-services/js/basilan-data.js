/* Everything about Basilan that the e-services app shows: services, forms, places, sample people and records.
   app.js holds the screens and the process. To make the site for another LGU, this is the file to replace.

   Sample data: every fee, processing time and requirement below is a placeholder until the office confirms it.
   All people, reference numbers, receipts and staff emails are made up. */
window.LGU = (() => {
'use strict';

const TBC = 'Sample, to be confirmed';

/* ---------- services ---------- */
// [id, name, icon]
const CATS = [
  ['permits', 'Quarry & Land', 'build'],
  ['tax', 'Local Tax', 'peso'],
  ['welfare', 'Social Welfare', 'heart'],
  ['health', 'Health', 'shield'],
  ['help', 'Citizen’s Charter', 'msg'],
  ['resid', 'My account', 'id']
];

// [id, category, name, office, verified residents only, status, processing time, fee, form pattern, description, opens on]
// Patterns: A free assistance · B permit · C pay a bill · D certified record · E inquiry
const SV = [
  ['quarry', 'permits', 'Quarry / Sand and Gravel Permit', 'Provincial Treasurer', 0, 'open', '5–10 working days', 'From ₱1,500', 'B', 'Permit to take sand, gravel and other quarry materials within the province.'],
  ['assess', 'permits', 'Real Property Appraisal & Assessment', 'Provincial Assessor', 0, 'open', '3–7 working days', '₱100', 'D', 'Appraisal and assessment of land and buildings, and certified copies of tax declarations.'],
  ['tax', 'tax', 'Local Tax Payment', 'Provincial Treasurer', 0, 'open', 'Real-time posting', 'Assessed dues', 'C', 'Look up your bill and pay your local taxes to the Provincial Treasurer’s Office.'],
  ['aics', 'welfare', 'AICS: Assistance to Individuals in Crisis Situation', 'PSWDO', 1, 'open', 'Varies by case', 'Free', 'A', 'Medical, burial, transport, food and education assistance for people in crisis.'],
  ['pension', 'welfare', 'Social Pension for Indigent Seniors', 'PSWDO', 1, 'open', 'Varies by case', 'Free', 'A', 'Application for the pension for indigent senior citizens.'],
  ['medcert', 'health', 'Medical Certificate', 'Provincial Health Office', 0, 'open', '1–3 working days', '₱100', 'D', 'Certificate of a check-up, treatment or confinement in a provincial health facility.'],
  ['charter', 'help', 'Citizen’s Charter Inquiry', 'Public Assistance Desk', 0, 'open', '3 working days', 'Free', 'E', 'Ask about a provincial service: its steps, requirements, fees and processing time.'],
  ['resid-app', 'resid', 'Resident Verification', 'Public Assistance Desk', 0, 'open', '1–3 days', 'Free', 'A', 'A one-time check that you live in Basilan. It opens the services for residents only.']
].map(a => ({id: a[0], cat: a[1], name: a[2], dept: a[3], resid: !!a[4], status: a[5], time: a[6], fee: a[7], pat: a[8], desc: a[9], opens: a[10] || '', account: a[0] === 'resid-app'}));

// services a guest can use without an account
const GUEST_OK = ['charter'];
const REF = {quarry: 'QRY', assess: 'ASM', tax: 'TAX', aics: 'AICS', pension: 'PEN', medcert: 'MED', charter: 'CCI', 'resid-app': 'RES'};
// services that end with a permit to download: [name on the permit, number prefix]
const PERMITS = {quarry: ['Quarry / Sand and Gravel Permit', 'QSG']};
// the bill in "Local Tax Payment"
const BILL = {label: 'Tax declaration or bill number', no: 'TD-2026-01187', amt: 3240.50, item: 'Real property tax · Residential lot', basic: 'Basic tax', second: 'Special Education Fund'};

/* ---------- forms ---------- */
const PROFILE_LEAD = 'Name and mobile come from your profile. Change them if this application is different.';
const DOC_LEAD = 'Choose saved files from your vault or upload new ones.';
const TERMS = 'I certify that the information I provide is true and correct. I understand that false statements may lead to denial of the application and legal action. I allow the Provincial Government of Basilan to process my personal data for this application under the Data Privacy Act of 2012 (RA 10173).';
const TERMS_INQUIRY = 'Your details are used only to answer this inquiry and are protected under the Data Privacy Act of 2012 (RA 10173). The Citizen’s Charter is the official reference for steps, requirements and fees.';

const page = (id, title, lead, more) => ({id, kind: 'form', title, lead: lead || '', ...more});
const ask = (id, step, label, type, req, more) => ({id, step, label, type, req, help: '', ...more});
const fee = (id, label, amt, on) => ({id, label, amt, note: TBC, ...(on ? {on} : {})});
const ELIG = {id: 'elig', kind: 'elig', title: 'Eligibility', lead: ''};
const terms = (text, title) => ({id: 'terms', kind: 'terms', title: title || 'Terms', lead: '', text: text || TERMS});
const REVIEW = {id: 'review', kind: 'review', title: 'Review', lead: ''};
const PAY = {id: 'pay', kind: 'pay', title: 'Pay', lead: ''};
const details = lead => page('details', 'Details', lead || PROFILE_LEAD, {prof: true});
const docs = () => page('docs', 'Documents', DOC_LEAD);

const PERMIT_TYPES = ['Sand and gravel permit', 'Quarry permit'];
const FORMS = {
  quarry: {
    steps: [
      {id: 'gen', kind: 'terms', title: 'General', lead: 'Read this before you start.', agree: 'I have read this and I agree.', text: `WHAT YOU NEED
• Valid ID of the applicant or owner.
• Proof of business registration, if a business is applying: DTI, SEC or CDA.
• Consent of the land owner, if you do not own the site.
• Photos of the site.

GOOD TO KNOW
• The permit covers only the site, the materials and the volume you write here.
• The evaluator may ask for more documents after checking your application.
• You pay only after your application is approved.

SAMPLE, TO BE CONFIRMED
The requirements, fees and processing time on this form are samples. The Provincial Government has not confirmed them yet.

` + TERMS},
      page('type', 'Permit type'),
      details(),
      page('site', 'Site', 'Where the materials will come from.'),
      docs(), REVIEW],
    fields: [
      ask('qt', 'type', 'What would you like to do?', 'choice', true, {opts: ['New application', 'Renewal']}),
      ask('qp', 'type', 'Which permit do you need?', 'choice', true, {opts: PERMIT_TYPES, help: 'The fee depends on this answer.'}),
      ask('q1', 'details', 'Business name', 'text', false, {ph: 'Leave blank if you apply as a person'}),
      ask('q2', 'details', 'Material', 'select', true, {opts: ['Sand', 'Gravel', 'Sand and gravel', 'Boulders', 'Limestone', 'Earth fill']}),
      ask('q3', 'details', 'Estimated volume (cubic meters)', 'number', true, {h: 1, ph: 'e.g. 200'}),
      ask('q4', 'details', 'Start date', 'date', true, {h: 1}),
      ask('q5', 'details', 'What will the materials be used for?', 'textarea', false),
      ask('q6', 'site', 'Site address', 'addr', true, {local: 1}),
      ask('q7', 'site', 'Pin the site on the map', 'pin', true),
      ask('q8', 'site', 'Do you own the land?', 'yn', true),
      ask('q9', 'docs', 'Valid ID', 'doc', true),
      ask('q10', 'docs', 'DTI / SEC / CDA registration', 'doc', false, {help: 'For businesses only.'}),
      ask('q11', 'docs', 'Consent of the land owner', 'doc', true, {if: ['q8', 'No'], help: 'A signed letter with a copy of the owner’s ID.'}),
      ask('q12', 'docs', 'Photo of the site', 'photo', false)],
    fees: [fee('p0', 'Filing fee', 500), fee('p1', 'Sand and gravel permit', 1000, ['qp', PERMIT_TYPES[0]]), fee('p2', 'Quarry permit', 5000, ['qp', PERMIT_TYPES[1]])]
  },
  assess: {
    steps: [page('type', 'Request type'), details(), docs(), REVIEW],
    fields: [
      ask('qt', 'type', 'What do you need?', 'choice', true, {opts: ['Certified copy of a tax declaration', 'New assessment of land or a building', 'Transfer of a tax declaration', 'Reassessment']}),
      ask('q1', 'details', 'Name of the property owner', 'text', true),
      ask('q2', 'details', 'Tax Declaration No.', 'text', false, {ph: 'If you have it'}),
      ask('q3', 'details', 'Property address', 'addr', true, {local: 1}),
      ask('q4', 'details', 'Kind of property', 'select', true, {opts: ['Residential', 'Agricultural', 'Commercial', 'Industrial', 'Others']}),
      ask('q5', 'details', 'Land area (sq. m.)', 'number', false),
      ask('q6', 'docs', 'Valid ID', 'doc', true),
      ask('q7', 'docs', 'Title or deed of the property', 'doc', true, {help: 'Land title, deed of sale or deed of donation.'}),
      ask('q8', 'docs', 'Authorization letter', 'doc', false, {help: 'If you are filing for someone else.'})],
    fees: [fee('p1', 'Assessment and certification fee', 100)]
  },
  tax: {steps: [PAY], fields: [], fees: []},
  aics: {
    steps: [ELIG, terms(), page('type', 'Assistance'), details(), docs(), REVIEW],
    fields: [
      ask('qt', 'type', 'What kind of help do you need?', 'choice', true, {opts: ['Medical assistance', 'Burial assistance', 'Transport assistance', 'Food assistance', 'Educational assistance']}),
      ask('q1', 'details', 'Address', 'text', true),
      ask('q2', 'details', 'Who needs the assistance?', 'text', true, {ph: 'Full name'}),
      ask('q3', 'details', 'Tell us what happened', 'textarea', true),
      ask('q4', 'docs', 'Valid ID', 'doc', true),
      ask('q5', 'docs', 'Barangay certificate of indigency', 'doc', true),
      ask('q6', 'docs', 'Proof of the need', 'doc', false, {help: 'For example, a hospital bill, prescription, death certificate or enrolment form.'})],
    fees: []
  },
  pension: {
    steps: [ELIG, terms(), details('For seniors aged 60 and above. ' + PROFILE_LEAD), docs(), REVIEW],
    fields: [
      ask('q1', 'details', 'Address', 'text', true),
      ask('q2', 'details', 'Date of birth of the senior citizen', 'date', true, {h: 1}),
      ask('q3', 'details', 'Senior citizen ID number', 'text', false, {h: 1}),
      ask('q4', 'details', 'Do you receive any other pension?', 'yn', true, {help: 'For example, SSS, GSIS or a veterans’ pension.'}),
      ask('q5', 'details', 'Do you have regular support from your family?', 'yn', true),
      ask('q6', 'docs', 'Senior citizen ID or proof of age', 'doc', true),
      ask('q7', 'docs', 'Barangay certificate of indigency', 'doc', true),
      ask('q8', 'docs', 'Recent photo', 'photo', false)],
    fees: []
  },
  medcert: {
    steps: [page('type', 'Request type'), details('Use the patient’s name exactly as it appears on the record.'), docs(), REVIEW],
    fields: [
      ask('qt', 'type', 'What is the certificate for?', 'choice', true, {opts: ['Check-up or consultation', 'Confinement', 'Treatment of an injury']}),
      ask('q1', 'details', 'Name of the patient', 'text', true),
      ask('q2', 'details', 'Date of the check-up or confinement', 'date', true, {h: 1}),
      ask('q3', 'details', 'Health facility', 'text', true, {h: 1, ph: 'Where the patient was seen'}),
      ask('q4', 'details', 'Purpose', 'select', true, {opts: ['Employment', 'School', 'Assistance', 'Travel', 'Others']}),
      ask('q5', 'docs', 'Valid ID', 'doc', true),
      ask('q6', 'docs', 'Authorization letter', 'doc', false, {help: 'If you are not the patient.'})],
    fees: [fee('p1', 'Medical certificate', 100)]
  },
  charter: {
    steps: [terms(TERMS_INQUIRY, 'Privacy'), page('cat', 'Topic'), page('details', 'Your question', 'Be as specific as you can.'), REVIEW],
    fields: [
      ask('qt', 'cat', 'What is it about?', 'choice', true, {opts: ['Requirements', 'Fees', 'Processing time', 'Which office to go to', 'Feedback on a service']}),
      ask('q1', 'details', 'Service or office', 'text', true, {ph: 'e.g. Provincial Assessor’s Office'}),
      ask('q2', 'details', 'Your question', 'textarea', true),
      ask('q3', 'details', 'Photo or document', 'doc', false)],
    fees: []
  },
  'resid-app': {
    steps: [ELIG, terms(), details(), docs(), REVIEW],
    fields: [
      ask('q1', 'details', 'Address', 'text', true),
      ask('q2', 'details', 'How long have you lived in Basilan?', 'select', true, {opts: ['Less than 6 months', '6 months to 1 year', '1 to 5 years', 'More than 5 years', 'Since birth']}),
      ask('q3', 'docs', 'Valid ID', 'doc', true),
      ask('q4', 'docs', 'Proof of address', 'doc', false, {help: 'Barangay certificate or a bill in your name.'})],
    fees: []
  }
};

/* ---------- places ---------- */
/* Barangays of the 11 municipalities and the City of Lamitan under the province.
   Source: PSA Philippine Standard Geographic Code (30 June 2026), from geoph-lite 2.0.0, CC BY 4.0. */
const BRGY = {
  "City of Lamitan": ["Arco", "Ba-as", "Baimbing", "Balagtasan", "Balas", "Balobo", "Bato", "Baungos", "Bohebessey", "Boheibu", "Bohenange", "Bohesapa", "Boheyakan", "Boheyawas", "Buahan", "Bulanting", "Bulingan", "Cabobo", "Calugusan", "Campo Uno", "Colonia", "Danit-Puntocan", "Kulay Bato", "Lebbuh", "Limo-ok", "Lo-ok", "Luksumbang", "Lumuton", "Maganda", "Malakas", "Maligaya", "Malinis", "Malo-ong Canal", "Malo-ong San Jose", "Matatag", "Matibay", "Parangbasak", "Sabong", "Santa Clara", "Sengal", "Simbangon", "Tandong Ahas", "Tumakid", "Ubit", "Ulame"],
  "Lantawan": ["Atong-atong", "Bagbagon", "Baungis", "Bulan-bulan", "Bulanza", "Calayan", "Calugusan", "Canibungan", "Landugan", "Lantawan Proper", "Lawi-lawi", "Lawila", "Lower Bañas", "Lower Manggas", "Luuk-Maluha", "Matarling", "Matikang", "Pamucalin", "Paniongan", "Parian-Baunoh", "Suba-an", "Switch Yakal", "Tairan", "Upper Bañas", "Upper Manggas"],
  "Maluso": ["Abong-Abong", "Batungal", "Calang Canas", "Fuente Maluso", "Guanan North", "Guanan South", "Limbubong", "Mahayahay Lower", "Mahayahay Upper", "Muslim Area", "Port Holland Zone I Pob.", "Port Holland Zone II Pob.", "Port Holland Zone III Pob.", "Port Holland Zone IV", "Port Holland Zone V", "Taberlongan", "Tamuk", "Townsite", "Tubigan", "Upper Garlayan"],
  "Sumisip": ["Bacung", "Baiwas", "Basak", "Benembengan Lower", "Benembengan Upper", "Bohe-languyan", "Buli-buli", "Cabcaban", "Cabengbeng Lower", "Cabengbeng Upper", "Ettub-ettub", "Guiong", "Kaum-Air", "Kaumpamatsakem", "Libug", "Limbocandis", "Lukketon", "Luuk-Bait", "Mahatalang", "Manaul", "Mangal", "Marang", "Mebak", "Sahaya Bohe Bato", "Sapah Bulak", "Sumisip Central", "Tikus", "Tongsengal", "Tumahubong"],
  "Tipo-Tipo": ["Badja", "Baguindan", "Banah", "Bangcuang", "Bohe-Tambak", "Bohebaca", "Bohelebung", "Lagayas", "Limbo-Upas", "Silangkum", "Tipo-tipo Proper"],
  "Tuburan": ["Bohetambis", "Calut", "Duga-a", "Katipunan", "Lahi-lahi", "Lower Sinangkapan", "Lower Tablas", "Mahawid", "Sinulatan", "Tablas Usew"],
  "Akbar": ["Caddayan", "Linongan", "Lower Bato-bato", "Mangalut", "Manguso", "Paguengan", "Semut", "Upper Bato-bato", "Upper Sinangkapan"],
  "Al-Barka": ["Apil-apil", "Bato-bato", "Bohe-Piang", "Bucalao", "Cambug", "Danapah", "Guinanta", "Kailih", "Kinukutan", "Kuhon", "Kuhon Lennuh", "Linuan", "Lookbisaya", "Macalang", "Magcawa", "Sangkahan"],
  "Hadji Mohammad Ajul": ["Basakan", "Buton", "Candiis", "Langil", "Langong", "Languyan", "Pintasan", "Seronggon", "Sibago", "Sulutan Matangal", "Tuburan Proper"],
  "Ungkaya Pukan": ["Amaloy", "Bohe-Pahuh", "Bohe-Suyak", "Cabangalan", "Danit", "Kamamburingan", "Matata", "Materling", "Pipil", "Sungkayut", "Tongbato", "Ulitan"],
  "Hadji Muhtamad": ["Baluk-baluk", "Dasalan", "Lubukan", "Luukbongsod", "Mananggal", "Palahangan", "Panducan", "Sangbay Big", "Sangbay Small", "Tausan"],
  "Tabuan-Lasa": ["Babag", "Balanting", "Boloh-boloh", "Bukut-Umus", "Kaumpurnah", "Lanawan", "Pisak-pisak", "Saluping", "Suligan", "Sulloh", "Tambulig Buton", "Tong-Umus"]
};
const OUTSIDE = 'Outside Basilan';
// municipal centres, OpenStreetMap: [latitude, longitude]
const TOWNS = {
  'City of Lamitan': [6.6600, 122.1405], Akbar: [6.6653, 122.1954], 'Al-Barka': [6.4911, 122.1419], 'Hadji Mohammad Ajul': [6.6428, 122.2732],
  'Hadji Muhtamad': [6.5662, 121.6976], Lantawan: [6.6387, 121.8403], Maluso: [6.5462, 121.8706], Sumisip: [6.4193, 122.0341],
  'Tabuan-Lasa': [6.3192, 121.9291], 'Tipo-Tipo': [6.5003, 122.1206], Tuburan: [6.6102, 122.1846], 'Ungkaya Pukan': [6.4951, 122.1056]
};
/* Coastline for the map pin, simplified. © OpenStreetMap contributors (ODbL).
   In a w x h box: longitude = lon0 + (x - w/2) / kx, latitude = lat0 - (y - h/2) / ky. */
const MAP = {small: ['Akbar', 'Tuburan', 'Tipo-Tipo', 'Ungkaya Pukan', 'Al-Barka'], w: 340, h: 260, lon0: 122.03, lat0: 6.53, kx: 276.5, ky: 276.4, coast: "M265 63L267 63L267 64L264 66L262 66L262 64zM155 68L158 68L159 70L159 72L156 73L157 75L155 79L152 81L146 80L145 77L146 73L149 71L153 71zM177 69L183 70L184 74L187 77L186 78L187 80L191 79L193 77L199 78L201 82L199 87L201 92L206 92L206 91L209 94L211 94L212 92L223 93L223 95L228 94L228 96L230 95L230 97L232 97L232 98L235 100L237 100L238 98L246 98L248 100L251 101L252 104L250 109L250 111L246 114L243 114L242 112L239 112L238 114L232 114L232 112L230 112L223 113L223 115L221 114L220 116L220 122L218 124L218 129L214 134L216 137L216 140L214 142L215 149L210 150L209 151L206 151L206 152L204 152L204 153L201 152L202 154L199 153L196 155L193 155L188 156L184 159L181 159L180 161L176 161L173 163L163 162L157 164L153 162L154 164L150 164L148 160L150 161L151 157L150 157L150 155L146 157L148 153L144 153L144 155L143 153L139 153L136 147L135 143L131 143L133 140L127 139L126 138L127 134L125 133L124 135L126 132L130 132L128 127L124 127L125 126L127 126L127 124L129 124L128 120L127 121L127 119L125 119L125 118L122 116L122 112L119 112L119 114L116 114L115 116L113 116L112 114L110 114L110 112L106 112L107 111L107 109L109 107L107 104L105 104L105 102L107 99L109 99L111 92L113 92L113 93L118 93L117 91L119 90L115 90L115 89L119 88L121 90L122 89L123 90L125 90L126 93L129 94L129 96L134 94L134 92L138 90L143 92L146 90L145 87L156 80L157 76L159 73L161 73L165 71L170 71L170 72L172 72zM270 70L272 70L274 73L270 73zM81 85L84 88L83 90L83 95L80 99L80 86zM51 88L54 90L55 95L60 96L60 99L59 100L57 104L58 110L57 122L55 113L56 109L54 106L51 104zM105 120L108 125L104 124zM218 143L220 143L221 146L225 149L225 153L222 153L220 151L216 151L216 149L218 148zM112 147L116 147L115 152L112 152L111 148zM154 176L157 177L159 183L151 184L149 183L148 179L151 179zM140 186L142 187L142 193L141 193L139 190zM151 190L153 191L153 193L155 193L155 191L159 191L160 195L158 198L161 198L156 199L156 195L154 195L155 194L153 194L153 195L151 197L150 195L150 191zM116 210L119 210L119 215L118 217L117 217L115 214z"};

/* ---------- contacts ---------- */
const CONTACT = {
  email: 'info@basilan.gov.ph',
  emergency: 'If someone is in danger, call <b>911</b> or the PDRRMO at <b>+63 966 755 4000</b> now.',
  office: 'Basilan People’s Capitol, Basilan Government Center, Sta. Clara, Lamitan City, Basilan 7302. Office hours: Monday to Friday, 8:00 AM to 5:00 PM.'
};

/* ---------- sample people ---------- */
const person = o => ({first: '', last: '', email: '', mobile: '', bday: '1985-05-14', sex: 'Female', house: '12', street: 'Sampaguita St.', brgy: 'Maganda', city: 'City of Lamitan', work: 'no', occ: '', resid: {status: 'none', no: '', since: ''}, ...o});
const PEOPLE = {
  main: person({first: 'Amina', last: 'Salih', email: 'amina.salih@example.com', mobile: '0917 555 0110', bday: '1990-04-12', house: '24', street: 'Mabini St.', work: 'yes', occ: 'Teacher', resid: {status: 'verified', no: 'BAS-0421-8873', since: '2025-08-19'}}),
  fresh: {first: 'Yusop', last: 'Karim', email: 'yusop.karim@example.com', mobile: '0918 555 0142', bday: '1998-06-15', sex: 'Male', brgy: 'Port Holland Zone IV', city: 'Maluso'},
  register: person({first: 'Fatima', last: 'Jalil', bday: '1994-08-21', house: '15', street: 'Rizal St.', brgy: 'Malinis', resid: {}}),
  deskId: person({first: 'Josefa', last: 'Lim', bday: '1968-03-09', house: '8', street: 'Bonifacio St.', brgy: 'Matatag', resid: {}}),
  walkNoPhone: person({first: 'Kalima', last: 'Abdul', bday: '1952-11-02', house: '41', street: 'Luna St.', temp: 1}),
  walkPay: person({first: 'Sitti', last: 'Omar', mobile: '0917 555 0121', temp: 1}),
  walkFix: person({first: 'Benjie', last: 'Flores', mobile: '0918 555 0177', sex: 'Male', bday: '1991-01-23', brgy: 'Malinis', temp: 1}),
  walkAccount: person({first: 'Hassan', last: 'Idris', mobile: '0917 555 0188', sex: 'Male', bday: '1989-07-30', email: 'hassan.idris@example.com', brgy: 'Matatag'})
};
const EVALUATOR = 'Nadia Ismael';

/* ---------- sample records ---------- */
const seed = D => ({
  user: {...PEOPLE.main, resid: {...PEOPLE.main.resid}},
  apps: [
    {ref: 'QRY-2026-118204', svc: 'quarry', title: 'Quarry / Sand and Gravel Permit — New', status: 'payment', orig: 'FOR PAYMENT', fee: 1500, fees: [{label: 'Filing fee', amt: 500}, {label: 'Sand and gravel permit', amt: 1000}], created: D(6), updated: D(1, 15), stage: 3, hist: [['submitted', D(6), 'You'], ['evaluation', D(5), 'Provincial Treasurer', 'Documents complete.'], ['payment', D(1, 15), EVALUATOR + ' · Provincial Treasurer Evaluator', 'Approved. Fee to pay: ₱1,500.00.']]},
    {ref: 'ASM-2026-044917', svc: 'assess', title: 'Real property — Transfer of a tax declaration', status: 'returned', orig: 'RETURNED TO APPLICANT', fee: 0, created: D(9), updated: D(2, 11), stage: 2, remark: 'The scan of the deed of sale is unreadable. Please upload a clearer copy.',
      files: [{label: 'Valid ID', file: 'national-id.jpg', size: '640 KB'}, {label: 'Title or deed of the property', file: 'deed-of-sale-scan.pdf', size: '3.1 MB'}],
      ans: [['What do you need?', 'Transfer of a tax declaration'], ['Name of the property owner', 'Amina Salih'], ['Kind of property', 'Residential']],
      fix: [{label: 'Title or deed of the property', why: 'Blurry or hard to read', note: 'The scan of the deed of sale is unreadable. Please upload a clearer copy.'}], okd: ['Application form', 'Valid ID'],
      hist: [['submitted', D(9), 'You'], ['evaluation', D(8), 'Provincial Assessor', 'Request checked.'], ['returned', D(2, 11), EVALUATOR + ' · Provincial Assessor Evaluator', 'The scan of the deed of sale is unreadable. Please upload a clearer copy.']]},
    {ref: 'MED-2026-772031', svc: 'medcert', title: 'Medical certificate — Check-up or consultation', status: 'evaluation', orig: 'PROCESSING', fee: 100, created: D(3), updated: D(1, 9), stage: 0, hist: [['submitted', D(3), 'You'], ['evaluation', D(1, 9), 'Provincial Health Office', 'Request is being processed.']]},
    {ref: 'CCI-2026-310558', svc: 'charter', title: 'Citizen’s Charter Inquiry — Requirements', status: 'submitted', orig: 'RECEIVED', fee: 0, created: D(0, 8), updated: D(0, 8), stage: 0, hist: [['submitted', D(0, 8), 'You', 'Sent to the Public Assistance Desk.']]},
    {ref: 'TAX-2026-109812', svc: 'tax', title: 'Local tax payment — TD-2026-00984', status: 'completed', orig: 'PAID', fee: 2860.75, created: D(20), updated: D(20), stage: 5, or: 'eOR-2026-5521873', hist: [['submitted', D(20), 'You'], ['payment', D(20), 'System', 'Assessed dues ₱2,860.75'], ['completed', D(20), 'Provincial Treasurer', 'Paid via GCash. eOR issued instantly.']]},
    {ref: 'AICS-2026-102210', svc: 'aics', title: 'AICS — Medical assistance', status: 'draft', orig: 'SAVED AS DRAFT', fee: 0, created: D(4), updated: D(4), stage: 0, hist: [['draft', D(4), 'You', 'Saved as draft.']]}
  ],
  // applications from other people, for the staff views
  queue: [
    {ref: 'QRY-2026-151902', svc: 'quarry', title: 'Quarry / Sand and Gravel Permit — Renewal', who: 'Rahim Sali · Sample Aggregates Supply', status: 'evaluation', stage: 1, sub: D(2), dept: 'Provincial Treasurer', fee: 0},
    {ref: 'AICS-2026-120145', svc: 'aics', title: 'AICS — Burial assistance', who: 'Nur Hassan', status: 'evaluation', stage: 0, sub: D(4), dept: 'PSWDO', fee: 0},
    {ref: 'ASM-2026-118377', svc: 'assess', title: 'Real property — Certified copy of a tax declaration', who: 'Liza Ramos', status: 'evaluation', stage: 2, sub: D(1), dept: 'Provincial Assessor', fee: 0},
    {ref: 'PEN-2026-145102', svc: 'pension', title: 'Social Pension for Indigent Seniors', who: 'Hadja Sampang', status: 'evaluation', stage: 1, sub: D(5), dept: 'PSWDO', fee: 0},
    {ref: 'MED-2026-130441', svc: 'medcert', title: 'Medical certificate — Confinement', who: 'Pedro Bautista', status: 'evaluation', stage: 0, sub: D(7), dept: 'Provincial Health Office', fee: 0}
  ],
  payq: [],
  receipts: [{or: 'eOR-2026-5521873', ref: 'TAX-2026-109812', what: 'Local tax payment — TD-2026-00984', amt: 2860.75, ch: 'GCash', date: D(20)}],
  cart: [],
  vault: [
    {id: 'v1', name: 'Resident verification slip', type: 'ID', status: 'verified', date: D(400), used: 6},
    {id: 'v2', name: 'National ID', type: 'ID', status: 'verified', date: D(210), used: 3},
    {id: 'v3', name: 'Barangay Clearance — Maganda', type: 'Clearance', status: 'expiring', date: D(170), used: 2, exp: 'Jan 15, 2027'},
    {id: 'v4', name: 'Proof of Billing — Electric bill, Nov 2026', type: 'Proof of address', status: 'pending', date: D(3), used: 0}
  ],
  notifs: [
    {id: 1, t: 'payment', ttl: 'Your quarry permit is ready for payment', body: 'Assessed fee ₱1,500.00. Pay online to release your permit.', ref: 'QRY-2026-118204', at: D(1, 15), read: false, ch: ['In-app', 'Email', 'SMS']},
    {id: 2, t: 'returned', ttl: 'Real property request returned', body: 'The evaluator asked for a clearer copy of the deed of sale.', ref: 'ASM-2026-044917', at: D(2, 11), read: false, ch: ['In-app', 'Email', 'SMS']},
    {id: 3, t: 'info', ttl: 'Medical certificate request is being processed', body: 'The Provincial Health Office has started processing your request.', ref: 'MED-2026-772031', at: D(1, 9), read: true, ch: ['In-app', 'Email']},
    {id: 4, t: 'doc', ttl: 'Barangay Clearance expires soon', body: 'Renew it before Jan 15, 2027 to keep using it in applications.', at: D(2, 8), read: true, ch: ['In-app']}
  ],
  settings: {banner: 'Sample notice: Basilan e-Services will be unavailable on Monday, Dec 28, 2026, 8:00–10:00 PM.', bannerOn: false},
  audit: [[D(0, 9), 'super.admin', 'Published the maintenance notice for Dec 28'], [D(1, 15), 'nadia.ismael', 'Approved QRY-2026-118204 for billing'], [D(2, 11), 'nadia.ismael', 'Asked to fix ASM-2026-044917'], [D(3, 16), 'dept.treasurer', 'Updated the time limit for quarry permits'], [D(4, 10), 'super.admin', 'Opened Social Pension applications']],
  users: [['Amina Salih', 'amina.salih@example.com', 'Citizen', 'Active'], ['Rahim Sali', 'rahim.sali@example.com', 'Citizen', 'Active'], ['Nur Hassan', 'nur.hassan@example.com', 'Citizen', 'Locked'], [EVALUATOR, 'evaluator03@example.com', 'Evaluator', 'Active'], ['PTO Cashier 01', 'cashier01@example.com', 'Cashier', 'Active']],
  dept: {name: 'Provincial Treasurer', fields: [], fees: [], sla: [['Checking', 3]], evals: []},
  role: 'public', authed: false, guest: false
});

/* payments: [reference, payor, service, amount, channel, result, days ago, hour, note] */
const PAYMENTS = [
  ['ASM-2026-170412', 'Mark Reyes', 'assess', 100, 'PesoNet', 'pay-verified', 0, 9, 'Matched to the Provincial Treasury bank statement.'],
  ['QRY-2026-149870', 'Sample Builders Supply', 'quarry', 5500, 'InstaPay', 'pay-verified', 0, 11, ''],
  ['MED-2026-117905', 'Grace Lim', 'medcert', 100, 'PesoNet', 'pay-rejected', 0, 14, 'Amount on the proof (₱10.00) does not match the assessed fee (₱100.00).'],
  ['TAX-2026-109340', 'Carlos Mendoza', 'tax', 6210.4, 'GCash', 'pay-online', 1, 8, ''],
  ['TAX-2026-144120', 'Sample Hardware', 'tax', 14880, 'PesoNet', 'pay-verified', 1, 10, ''],
  ['QRY-2026-130102', 'Omar Tahil', 'quarry', 1500, 'Over-the-counter deposit', 'pay-rejected', 1, 15, 'Deposit slip is unreadable. Please upload a clearer photo.'],
  ['MED-2026-169981', 'Joy Santos', 'medcert', 100, 'Maya', 'pay-online', 2, 13, ''],
  ['ASM-2026-149001', 'Rosita Tan', 'assess', 100, 'PesoNet', 'pay-verified', 3, 9, ''],
  ['TAX-2026-117511', 'Nilo Garcia', 'tax', 1980.25, 'Card', 'pay-online', 3, 16, '']
];
/* evaluator decisions: [reference, title, applicant, service, result, days ago, hour, note] */
const DECISIONS = [
  ['QRY-2026-150980', 'Quarry / Sand and Gravel Permit — New', 'Omar Tahil', 'quarry', 'ev-approve', 0, 10, 'All documents complete. Fee ₱1,500.00.'],
  ['ASM-2026-118020', 'Real property — New assessment', 'Ella Navarro', 'assess', 'ev-approve', 0, 11, 'Approved for billing. Fee ₱100.00.'],
  ['AICS-2026-119877', 'AICS — Medical assistance', 'Ben Ocampo', 'aics', 'ev-return', 0, 13, 'The hospital bill has no date. Please upload a complete copy.'],
  ['PEN-2026-150544', 'Social Pension for Indigent Seniors', 'Halima Asid', 'pension', 'ev-approve', 1, 9, 'Requirements complete.'],
  ['QRY-2026-130288', 'Quarry / Sand and Gravel Permit — New', 'Rey Aquino', 'quarry', 'ev-deny', 1, 15, 'The site is inside a protected area.'],
  ['MED-2026-117760', 'Medical certificate — Check-up or consultation', 'Jun Alih', 'medcert', 'ev-approve', 2, 10, '']
];
/* the signed-in citizen's own payments: [reference, title, service, amount, channel, result, days ago, hour, receipt, note] */
const OWN_PAYMENTS = [
  ['TAX-2026-109812', 'Local tax payment — TD-2026-00984', 'tax', 2860.75, 'GCash', 'pay-online', 20, 10, 'eOR-2026-5521873', ''],
  ['MED-2026-165110', 'Medical certificate — Treatment of an injury', 'medcert', 100, 'PesoNet', 'pay-rejected', 9, 14, '', 'Bank reference not found in the Provincial Treasury bank statement.'],
  ['MED-2026-165110', 'Medical certificate — Treatment of an injury', 'medcert', 100, 'Maya', 'pay-online', 9, 16, 'eOR-2026-5490217', '']
];
/* bank transfers waiting for the cashier */
const TRANSFERS = D => [
  {ref: 'ASM-2026-171880', who: 'Ana Villanueva', svc: 'assess', title: 'Real property — Certified copy of a tax declaration', amt: 100, paid: 100, ch: 'PesoNet', sub: D(1, 13), proof: 'pesonet-ref-88213.pdf', bank: 'PN88213405', acct: 'BPI •••• 2291'},
  {ref: 'QRY-2026-150113', who: 'Sample Aggregates Supply', svc: 'quarry', title: 'Quarry / Sand and Gravel Permit — Renewal', amt: 5500, paid: 5500, ch: 'PesoNet', sub: D(2, 10), proof: 'bank-transfer-0927.png', bank: 'PN88190277', acct: 'BDO •••• 7710'},
  {ref: 'MED-2026-118455', who: 'Rosa Dimaculangan', svc: 'medcert', title: 'Medical certificate — Confinement', amt: 100, paid: 50, ch: 'InstaPay', sub: D(0, 8), proof: 'instapay-receipt.jpg', bank: 'IP33019872', acct: 'GoTyme •••• 0451'},
  {ref: 'TAX-2026-145230', who: 'Sample Trading Corp.', svc: 'tax', title: 'Local tax payment — TD-2026-01045', amt: 9875.6, paid: 9875.6, ch: 'Over-the-counter deposit', sub: D(0, 10), proof: 'deposit-slip-landbank.jpg', bank: 'LBP-OTC-552180', acct: 'Landbank deposit'}
];
const UNMATCHED = D => ({ref: 'ASM-2026-130377', who: 'Danilo Perez', svc: 'assess', title: 'Real property — Reassessment', amt: 100, paid: 100, ch: 'PesoNet', sub: D(1, 15), proof: 'transfer-screenshot.png', bank: 'PN-UNKNOWN-77', acct: 'Metrobank •••• 8832', nf: true});
/* someone with a code who will pay at the Capitol */
const COUNTER = D => ({code: 'PAY-20418', who: 'Omar Tahil', at: D(0, 9), items: [{ref: 'QRY-2026-150980', svc: 'quarry', title: 'Quarry / Sand and Gravel Permit — New', amt: 1500}, {ref: 'MED-2026-119412', svc: 'medcert', title: 'Medical certificate — Check-up or consultation', amt: 100}]});

/* walk-in applications: who, reference, service, title, plus what differs from a new filing */
const WALKINS = [
  {who: 'walkNoPhone', state: 'done', ref: 'QRY-2026-204417', svc: 'quarry', title: 'Quarry / Sand and Gravel Permit — New', fees: [{label: 'Filing fee', amt: 500}, {label: 'Sand and gravel permit', amt: 1000}], or: 'eOR-2026-5510442', permit: 'QSG-2026-40218',
    ans: [['What would you like to do?', 'New application'], ['Which permit do you need?', PERMIT_TYPES[0]], ['Full name', ''], ['Mobile', ''], ['Material', 'Sand and gravel'], ['Estimated volume (cubic meters)', '60']], files: [{label: 'Valid ID', file: 'senior-id.jpg', size: '700 KB'}]},
  {who: 'walkPay', state: 'pay', ref: 'MED-2026-310552', svc: 'medcert', title: 'Medical certificate — Check-up or consultation', fees: [{label: 'Medical certificate', amt: 100}],
    ans: [['What is the certificate for?', 'Check-up or consultation'], ['Full name', ''], ['Mobile', ''], ['Purpose', 'Employment']], files: [{label: 'Valid ID', file: 'national-id.jpg', size: '540 KB'}]},
  {who: 'walkFix', state: 'fix', ref: 'ASM-2026-310617', svc: 'assess', title: 'Real property — Certified copy of a tax declaration',
    ans: [['What do you need?', 'Certified copy of a tax declaration'], ['Full name', ''], ['Mobile', ''], ['Name of the property owner', 'Benjie Flores'], ['Kind of property', 'Residential']], files: [{label: 'Valid ID', file: 'drivers-license.jpg', size: '540 KB'}, {label: 'Title or deed of the property', file: 'land-title.pdf', size: '1.4 MB'}],
    fix: {label: 'Title or deed of the property', why: 'Blurry or hard to read', note: 'The title number can’t be read.'}}
];

/* ---------- help chat: words people type, in English and Filipino ---------- */
const CHAT = {
  quarry: 'quarry|sand|gravel|buhangin|graba|boulder|limestone',
  tax: 'amilyar|property tax|land tax|local tax|pay.*\\btax|buwis|\\brpt\\b',
  assess: 'assess|apprais|tax declaration|property value|lupa|title of land',
  aics: 'aics|crisis|burial|libing|ayuda|tulong|financial assistance|medical assistance|social welfare',
  pension: 'pension|indigent|lolo|lola',
  medcert: 'medical cert|med ?cert|medical certificate|hospital record',
  charter: 'charter|complain|reklamo|inquiry|feedback|tanong',
  'resid-app': 'resident verif|verif|resident no|proof of residency'
};
/* buttons shown on the login page */
const POPULAR = [['tax', 'peso', 'Pay local tax'], ['quarry', 'build', 'Quarry permit'], ['aics', 'heart', 'AICS'], ['medcert', 'file', 'Medical certificate'], ['charter', 'msg', 'Ask about a service']];
const QUICK = ['tax', 'quarry', 'aics', 'medcert'];
const DESK_TOP = ['aics', 'pension', 'medcert', 'quarry', 'resid-app'];

return {TBC, CATS, SV, GUEST_OK, REF, PERMITS, BILL, TERMS, FORMS, BRGY, OUTSIDE, TOWNS, MAP, CONTACT, PEOPLE, EVALUATOR, seed, PAYMENTS, DECISIONS, OWN_PAYMENTS, TRANSFERS, UNMATCHED, COUNTER, WALKINS, CHAT, POPULAR, QUICK, DESK_TOP};
})();
