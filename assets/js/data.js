/* CHIGO TECH catalogue seed. Replace with real, authorised supplier data (or import via Admin > Feeds). */
window.CONFIG = {
  brand: 'CHIGO TECH',
  currency: 'ZAR',
  whatsapp: '',            // digits only, e.g. 27821234567 (set in Admin > Settings)
  email: '',               // support email (set in Admin > Settings)
  phone: '',
  freeShippingOver: 1500,
  shipStandard: 89,
  shipExpress: 149,
  adminEmail: 'admin@chigotech.co.za',
  payfast: { mode: 'sandbox', merchantId: '10000100', merchantKey: '46f0cd694581a', passphrase: '' },
  testPayments: true       // lets you complete orders without leaving the site while building
};

window.SUBS = {
  'pens':['Pens','stationery-office'],'pencils':['Pencils','stationery-office'],'markers':['Markers','stationery-office'],
  'staplers':['Staplers','stationery-office'],'staples':['Staples','stationery-office'],'scissors':['Scissors','stationery-office'],
  'calculators':['Calculators','stationery-office'],'clipboards':['Clipboards','stationery-office'],'filing':['Filing products','stationery-office'],
  'paper':['Paper','stationery-office'],'envelopes':['Envelopes','stationery-office'],'adhesives-tapes':['Adhesives & tapes','stationery-office'],
  'office-accessories':['Office accessories','stationery-office'],
  'headphones':['Headphones','tech-accessories'],'wireless-microphones':['Wireless microphones','tech-accessories'],'webcams':['Webcams','tech-accessories'],
  'laptop-stands':['Laptop stands','tech-accessories'],'laptop-bags':['Laptop bags','tech-accessories'],'pc-accessories':['Computer accessories','tech-accessories'],
  'mouse-pads':['Mouse pads','tech-accessories'],'charging':['Charging accessories','tech-accessories'],'phone-accessories':['Phone accessories','tech-accessories'],
  'power-electrical':['Power & electrical','tech-accessories'],
  'diaries':['Diaries','promotional-gifts'],'notebooks':['Notebooks','promotional-gifts'],'promo-pens':['Promotional pens','promotional-gifts'],
  'water-bottles':['Water bottles','promotional-gifts'],'coffee-mugs':['Coffee mugs','promotional-gifts'],'tote-bags':['Tote bags','promotional-gifts'],
  'branded-gifts':['Branded gifts','promotional-gifts'],'corporate-stationery':['Corporate stationery','promotional-gifts'],
  'exercise-books':['Exercise books','school-essentials'],'school-stationery':['School stationery','school-essentials'],'writing-supplies':['Writing supplies','school-essentials'],
  'school-calculators':['School calculators','school-essentials'],'school-accessories':['School accessories','school-essentials']
};

/* Departments and collections. Every slug here resolves at #/c/<slug>. */
window.COLLECTIONS = {
  'stationery-office':{name:'Stationery & Office',dept:true,tag:'Pens, paper, filing and desk essentials',art:['stapler','pen','calculator'],subs:['pens','pencils','markers','staplers','staples','scissors','calculators','clipboards','filing','paper','envelopes','adhesives-tapes','office-accessories']},
  'school-essentials':{name:'School Essentials',dept:true,tag:'Everything for the school year',art:['exercisebook','backpack','pencilcase'],subs:['exercise-books','school-stationery','writing-supplies','school-calculators','school-accessories']},
  'tech-accessories':{name:'Technology & Accessories',dept:true,tag:'Audio, video, charging and desk tech',art:['headphones','webcam','powerbank'],subs:['headphones','wireless-microphones','webcams','laptop-stands','laptop-bags','pc-accessories','mouse-pads','charging','phone-accessories','power-electrical']},
  'promotional-gifts':{name:'Promotional Gifts & Branding',short:'Promotional Gifts',dept:true,tag:'Gifts and merchandise ready for your logo',art:['bottle','mug','notebook'],subs:['diaries','notebooks','promo-pens','water-bottles','coffee-mugs','tote-bags','branded-gifts','corporate-stationery']},
  'computer-accessories':{name:'Computer Accessories',dept:true,tag:'Stands, bags, mice, keyboards and mats',art:['keyboard','mouse','stand'],subs:['webcams','laptop-stands','laptop-bags','pc-accessories','mouse-pads']},
  'electronics':{name:'Electronics',dept:true,tag:'Headphones, microphones, power and charging',art:['mic','headphones','charger'],subs:['headphones','wireless-microphones','charging','phone-accessories','power-electrical']},
  'books-pads':{name:'Books & Pads',tag:'Notebooks, diaries and exercise books',subs:['notebooks','diaries','exercise-books','corporate-stationery']},
  'copy-paper':{name:'Copy Paper & More',tag:'Paper, envelopes and filing',subs:['paper','envelopes','filing','clipboards']},
  'writing-correction':{name:'Writing & Correction',tag:'Pens, pencils, markers and school writing supplies',subs:['pens','pencils','markers','writing-supplies','promo-pens']},
  'adhesives-tapes-c':{name:'Adhesives & Tapes',tag:'Tape, glue and fixings',subs:['adhesives-tapes']}
};
Object.keys(SUBS).forEach(function(s){ COLLECTIONS[s]={name:SUBS[s][0],sub:true,parent:SUBS[s][1],subs:[s]}; });

/* name|sub|art|colour|price|sale|stock|description|specs k:v;k:v|variants Label=a,b;Label=a,b */
window.SEED = [
'Aurora Wireless Noise-Cancelling Headphones|headphones|headphones|#247BFF|1299|999|14|Over-ear Bluetooth headphones with active noise cancelling, soft memory-foam cushions and a long-life battery for work and travel.|Connection:Bluetooth 5.3;Battery:Up to 40 hours;Charging:USB-C;Weight:260 g|Colour=Blue,Black,White',
'StudioPods Wired Headset|headphones|headphones|#8994A8|599||22|Comfortable over-ear stereo headset with an inline microphone, ideal for calls, classes and gaming.|Connection:3.5 mm jack;Cable:1.8 m;Microphone:Inline boom;Driver:40 mm|Colour=Black,Silver',
'Pulse Wireless Lapel Microphone Kit|wireless-microphones|mic|#00D5FF|899|749|9|Clip-on wireless microphone with a plug-in receiver for presentations, videos and live streams. Clear voice pick-up with low latency.|Range:Up to 30 m;Battery:6 hours;Receiver:USB-C and Lightning;Kit:2 mics + receiver|Model=Single mic,Dual mic',
'Vox Handheld Wireless Microphone|wireless-microphones|mic|#247BFF|1099||6|Rugged handheld wireless microphone with rechargeable battery and a plug-and-play receiver. Built for events, classrooms and churches.|Range:Up to 40 m;Battery:8 hours;Receiver:6.35 mm and 3.5 mm;Pattern:Cardioid|Colour=Black,Gold',
'Lens 1080p Webcam|webcams|webcam|#247BFF|549|449|25|Full HD webcam with autofocus and a built-in microphone. Plug in and start your video call.|Resolution:1920 x 1080 at 30 fps;Field of view:90 degrees;Connection:USB-A;Privacy:Lens cover included|Colour=Black,White',
'Lens 4K Pro Webcam|webcams|webcam|#00D5FF|1299||7|4K webcam with a wide-angle lens, low-light correction and dual noise-reducing microphones for sharp, professional video.|Resolution:3840 x 2160 at 30 fps;Field of view:Adjustable 65-90 degrees;Connection:USB-C;Mount:Monitor clip and tripod thread',
'Elevate Aluminium Laptop Stand|laptop-stands|stand|#8994A8|349|299|30|Ergonomic aluminium stand that lifts your laptop to eye level and keeps it cool. Fits laptops from 11 to 17 inches.|Material:Aluminium alloy;Height:6 levels;Fits:11-17 inch;Load:Up to 10 kg|Colour=Silver,Space grey',
'Slate Foldable Laptop Stand|laptop-stands|stand|#101827|249||40|Lightweight folding stand that packs flat into your bag. Non-slip pads protect your laptop and desk.|Material:ABS and silicone;Folded size:25 x 5 cm;Fits:10-16 inch;Weight:210 g',
'Commuter 15.6 inch Laptop Bag|laptop-bags|laptopbag|#247BFF|449|379|18|Padded laptop bag with a water-resistant shell, front pocket and a trolley sleeve for easy commuting.|Fits:Up to 15.6 inch;Material:Water-resistant polyester;Pockets:3;Dimensions:40 x 29 x 6 cm|Colour=Black,Navy,Grey',
'Voyage Laptop Backpack|laptop-bags|backpack|#00D5FF|699||12|Roomy backpack with a padded laptop compartment, USB charging port and hidden anti-theft pocket.|Fits:Up to 17 inch;Capacity:28 L;Port:External USB;Material:Water-resistant nylon|Colour=Black,Navy',
'Glide Wireless Mouse|pc-accessories|mouse|#247BFF|229|189|35|Quiet-click wireless mouse with an adjustable DPI and a rechargeable battery. Works with Windows and macOS.|Connection:2.4 GHz and Bluetooth;DPI:800 / 1200 / 1600;Battery:Up to 60 days;Weight:85 g|Colour=Black,White,Blue',
'Edge Mechanical Keyboard|pc-accessories|keyboard|#00D5FF|899|749|10|Compact mechanical keyboard with tactile switches and per-key backlighting.|Layout:87 keys;Switches:Tactile;Connection:USB-C detachable;Backlight:RGB',
'Flash USB 3.0 Flash Drive 64GB|pc-accessories|usb|#247BFF|129||60|Fast and compact flash drive for documents, photos and backups.|Capacity:64 GB;Interface:USB 3.0;Read speed:Up to 100 MB/s;Design:Metal swivel cap|Capacity=32GB,64GB,128GB',
'Arena XL Desk Mat|mouse-pads|deskmat|#247BFF|249|199|28|Extra-large stitched desk mat with a smooth cloth top and non-slip rubber base. Fits keyboard and mouse.|Size:80 x 30 cm;Thickness:3 mm;Surface:Micro-weave cloth;Base:Natural rubber|Colour=Black,Navy',
'Glow RGB Mouse Pad|mouse-pads|deskmat|#00D5FF|179||33|Smooth gaming mouse pad with a glowing edge and USB power.|Size:35 x 25 cm;Lighting:RGB edge;Power:USB-A;Base:Non-slip rubber',
'Volt 20W USB-C Fast Charger|charging|charger|#F4F7FF|179|149|45|Compact fast charger for phones and tablets. Over-heat and short-circuit protection built in.|Output:20 W USB-C PD;Input:100-240 V;Safety:Over-current protection;Plug:South African 3-pin round|Colour=White,Black',
'Reserve 10000mAh Power Bank|charging|powerbank|#247BFF|349|299|20|Slim power bank with two outputs and an LED charge indicator. Keeps you going through load shedding.|Capacity:10 000 mAh;Ports:USB-C PD + USB-A;Output:Up to 20 W;Indicator:4 LED|Colour=Black,White',
'Braided USB-C Cable 2 m|charging|cable|#00D5FF|89||80|Durable braided cable for fast charging and data sync.|Length:2 m;Connectors:USB-A to USB-C;Rating:Up to 60 W;Bend life:10 000+|Colour=Black,Blue,Red',
'Shield Phone Case|phone-accessories|phone|#247BFF|129||50|Shock-absorbing case with raised edges to protect your screen and camera.|Material:TPU and polycarbonate;Protection:Drop and scratch;Charging:Wireless compatible|Colour=Black,Clear,Blue',
'Orbit Phone Stand|phone-accessories|phone|#8994A8|79||60|Adjustable desk stand for phones and small tablets. Perfect for video calls and recipes.|Material:Aluminium;Angle:Adjustable;Fits:4-10 inch devices|Colour=Silver,Black',
'Surge 4-Way Power Strip|power-electrical|powerstrip|#F4F7FF|249|219|24|Surge-protected extension with four sockets, master switch and 2 m cable.|Sockets:4 x SA 3-pin;Surge:Protected;Cable:2 m;Rating:16 A',
'Universal Travel Adapter|power-electrical|charger|#8994A8|199||0|Worldwide travel adapter with USB charging ports.|Compatible:150+ countries;USB:2 x USB-A, 1 x USB-C;Fuse:Replaceable',
'Gel Pens 12-Pack|pens|pen|#247BFF|69|55|120|Smooth-writing gel pens in assorted colours with comfort grips.|Tip:0.7 mm;Pack:12;Ink:Quick-dry gel|Colour=Assorted,Blue,Black',
'Ballpoint Pens Box of 50|pens|pen|#00D5FF|119||90|Reliable everyday ballpoint pens, bought by the box for offices and classrooms.|Tip:1.0 mm;Pack:50;Ink:Blue|Ink=Blue,Black',
'HB Pencils 24-Pack|pencils|pencil|#F5C542|49||150|Pre-sharpened HB pencils with smooth graphite cores and eraser tops.|Grade:HB;Pack:24;Finish:Eraser tip',
'Permanent Markers 8-Pack|markers|marker|#247BFF|89|75|70|Bold permanent markers that write on paper, plastic, glass and metal.|Tip:Bullet;Pack:8;Ink:Water- and fade-resistant',
'Whiteboard Markers 4-Pack|markers|marker|#00D5FF|59||85|Low-odour dry-erase markers that wipe clean.|Tip:Bullet 2 mm;Pack:4;Colours:Black, blue, red, green',
'Heavy-Duty Desk Stapler|staplers|stapler|#247BFF|129|109|40|All-metal desk stapler for up to 50 sheets. Anti-jam mechanism and non-slip base.|Capacity:50 sheets;Staples:24/6, 26/6;Material:Metal|Colour=Black,Blue',
'Staples 26/6 Box of 5000|staples|staples|#8994A8|25||200|Galvanised staples that suit most desk staplers.|Size:26/6;Qty:5 000;Finish:Galvanised',
'Office Scissors 21 cm|scissors|scissors|#247BFF|49||60|Stainless steel scissors with soft-grip handles.|Length:21 cm;Blade:Stainless steel;Handle:Soft-grip',
'12-Digit Desktop Calculator|calculators|calculator|#247BFF|149|129|38|Large-display desktop calculator with tax functions and dual power.|Display:12 digits;Power:Solar and battery;Functions:Tax, memory, percentage',
'A4 Clipboard with Cover|clipboards|clipboard|#8994A8|59||55|Sturdy hardboard clipboard with a strong spring clip.|Size:A4;Material:Hardboard;Clip:Metal spring',
'A4 Lever Arch File|filing|folder|#247BFF|69||100|Heavy-duty lever arch file with a finger hole, edge protectors and label holder.|Size:A4;Spine:75 mm;Capacity:500 sheets|Colour=Blue,Black,Red,Green',
'Copy Paper A4 80gsm, 500 Sheets|paper|paper|#247BFF|109|95|200|Bright white multi-purpose copy paper suitable for printers and copiers.|Size:A4;Weight:80 gsm;Sheets:500;Brightness:White',
'DL Envelopes Box of 100|envelopes|envelope|#F4F7FF|79||75|Gummed white DL envelopes for letters, invoices and statements.|Size:DL 110 x 220 mm;Qty:100;Seal:Gummed',
'Clear Tape Rolls 6-Pack|adhesives-tapes|tape|#00D5FF|69|59|90|Clear tape rolls with easy tear and a strong, invisible bond.|Width:18 mm;Length:30 m;Pack:6',
'Glue Sticks 6-Pack|adhesives-tapes|gluestick|#247BFF|45||110|Non-toxic glue sticks that dry clear. Safe for school use.|Size:8 g;Pack:6;Type:Non-toxic',
'Mesh Desk Organiser|office-accessories|penholder|#247BFF|179||30|Metal mesh pen holder to keep your desk neat and your stationery close.|Material:Powder-coated steel;Size:10 x 10 x 10 cm|Colour=Black,Silver',
'Executive Diary 2027|diaries|notebook|#101827|189|159|35|A5 day-a-page 2027 diary with a soft-touch cover, ribbon marker and elastic closure.|Size:A5;Layout:Day per page;Year:2027;Cover:Soft-touch PU|Colour=Black,Navy,Burgundy',
'A5 Hardcover Notebook|notebooks|notebook|#247BFF|99||80|Ruled hardcover notebook with 160 pages of thick paper. Popular for branding.|Size:A5;Pages:160;Ruling:Lined;Closure:Elastic band|Colour=Blue,Black,Grey',
'Metal Click Pen (Brandable)|promo-pens|pen|#8994A8|39||300|Slim metal pen with a smooth ink flow. Ideal for logo engraving.|Material:Metal;Ink:Blue;Branding:Engraving or print',
'Steel Water Bottle 750 ml|water-bottles|bottle|#247BFF|199|169|45|Double-wall vacuum bottle that keeps drinks cold for 24 hours or hot for 12.|Volume:750 ml;Material:Stainless steel;Insulation:Double-wall vacuum|Colour=Blue,Black,White,Silver',
'Ceramic Coffee Mug 350 ml|coffee-mugs|mug|#F4F7FF|79||100|Classic ceramic mug with a glossy finish. Dishwasher and microwave safe.|Volume:350 ml;Material:Ceramic;Branding:Full-wrap print|Colour=White,Black,Blue',
'Cotton Tote Bag|tote-bags|tote|#E9D9B8|59|49|150|Strong 100% cotton tote with long handles. Great for events and shops.|Material:100% cotton, 140 gsm;Size:38 x 42 cm;Handles:70 cm|Colour=Natural,Black,Navy',
'Corporate Gift Box Set|branded-gifts|giftbox|#00D5FF|449|399|20|Presentation gift box with a notebook, pen and bottle. Ready for your logo.|Contents:Notebook, pen, bottle;Box:Magnetic closure;Branding:Print or engrave',
'Corporate A5 Notepad|corporate-stationery|paper|#247BFF|45||200|Glued 50-sheet notepads that can be printed with your branding.|Size:A5;Sheets:50;Branding:Cover print',
'A4 Exercise Books 72 Page, 10-Pack|exercise-books|exercisebook|#247BFF|159|139|90|Durable laminated cover exercise books, ruled for school work.|Size:A4;Pages:72;Pack:10;Ruling:Feint and margin|Ruling=Lined,Squared',
'Colour Pencils 24-Pack|school-stationery|pencil|#E94F6C|79||75|Vibrant colour pencils with strong leads that resist breaking.|Pack:24;Lead:3 mm;Wood:Sustainable',
'Maths Geometry Set|school-stationery|geometry|#00D5FF|69||60|Complete set with ruler, protractor, set squares and compass in a hard case.|Pieces:9;Case:Hard plastic',
'Erasable Pens 6-Pack|writing-supplies|pen|#247BFF|89||55|Smooth gel pens with ink you can rub out.|Tip:0.7 mm;Pack:6;Ink:Erasable gel',
'Scientific Calculator 240 Functions|school-calculators|calculator|#101827|249|219|30|Two-line display scientific calculator approved for most school curricula.|Functions:240;Display:2-line;Power:Solar and battery',
'School Backpack|school-accessories|backpack|#247BFF|399||25|Hard-wearing school backpack with padded back and reflective strips.|Capacity:25 L;Material:Tear-resistant nylon;Features:Padded straps, bottle pocket|Colour=Blue,Black,Red',
'Zip Pencil Case|school-accessories|pencilcase|#00D5FF|89||50|Spacious pencil case with a durable zip.|Size:21 x 9 cm;Material:Canvas|Colour=Blue,Black,Pink'
];
