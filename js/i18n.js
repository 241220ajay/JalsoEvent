/* Gujarati text for the site. To correct a translation, change the text on the right.
   Keep {0}, {1}: they are replaced by names, amounts and numbers. */
(function (root) {
  'use strict';
  const GU = {
    // Names used across the site
    'Gorilla': 'ગોરિલા', 'Panda': 'પાંડા', 'Blue fox': 'બ્લુ ફોક્સ', 'Pink cat': 'પિંક કેટ', 'Red rabbit': 'રેડ રેબિટ', 'Dangerous gorilla': 'ડેન્જરસ ગોરિલા', 'Horned monster': 'શિંગડાવાળો મોન્સ્ટર',
    'Birthday': 'જન્મદિવસ', 'Wedding': 'લગ્ન', 'Baby shower': 'સીમંત', 'Shop opening': 'દુકાનનું ઉદ્ઘાટન',
    'Cash': 'રોકડ', 'UPI': 'UPI', 'Bank transfer': 'બેંક ટ્રાન્સફર',
    'Morning': 'સવાર', 'Evening': 'સાંજ', 'Night': 'રાત',
    '5 am to 12 pm': 'સવારે 5 થી બપોરે 12', '12 pm to 6 pm': 'બપોરે 12 થી સાંજે 6', '6 pm to 2 am': 'સાંજે 6 થી રાત્રે 2',
    'advance': 'એડવાન્સ', 'payment': 'ચુકવણી',

    // Sign in
    'Jalso Event bookings': 'જલસો ઈવેન્ટ બુકિંગ', 'Jalso Event, Surat': 'જલસો ઈવેન્ટ, સુરત', 'Loading': 'લોડ થઈ રહ્યું છે',
    'Test mode: logins and bookings are saved only in this browser. Use sample details, not real customers.': 'ટેસ્ટ મોડ: લોગિન અને બુકિંગ ફક્ત આ બ્રાઉઝરમાં સેવ થાય છે. સાચા ગ્રાહકની નહીં, નમૂનાની વિગતો વાપરો.',
    'Create the admin account': 'એડમિન એકાઉન્ટ બનાવો', 'Create admin account': 'એડમિન એકાઉન્ટ બનાવો', 'Sign in': 'સાઇન ઇન કરો', 'Sign out': 'સાઇન આઉટ',
    'The admin can log bookings and add other users.': 'એડમિન બુકિંગ નોંધી શકે છે અને બીજા યુઝર ઉમેરી શકે છે.', 'For Jalso Event staff only.': 'ફક્ત જલસો ઈવેન્ટના સ્ટાફ માટે.',
    'Your name': 'તમારું નામ', 'Email': 'ઈમેલ', 'Password': 'પાસવર્ડ', 'Forgot password': 'પાસવર્ડ ભૂલી ગયા?', '{0} on Instagram': 'ઇન્સ્ટાગ્રામ પર {0}',
    'Could not sign in. Try again.': 'સાઇન ઇન થયું નહીં. ફરી પ્રયાસ કરો.', 'Enter your email first.': 'પહેલા તમારો ઈમેલ લખો.',
    'If this email has an account, a reset link is on its way. Check spam too.': 'આ ઈમેલનું એકાઉન્ટ હશે તો પાસવર્ડ બદલવાની લિંક મોકલી છે. સ્પામ ફોલ્ડર પણ જુઓ.',

    // Top of the page and filters
    'New booking': 'નવું બુકિંગ', 'Cartoons': 'કાર્ટૂન', 'Users': 'યુઝર', 'Language': 'ભાષા', '{0}, admin': '{0}, એડમિન',
    'No events today': 'આજે કોઈ ઈવેન્ટ નથી', '1 event today': 'આજે 1 ઈવેન્ટ', '{0} events today': 'આજે {0} ઈવેન્ટ', '{0} to collect': '{0} લેવાના બાકી', 'all payments received': 'બધી ચુકવણી મળી ગઈ',
    '1 order to complete': '1 ઓર્ડર પૂર્ણ કરવાનો બાકી', '{0} orders to complete': '{0} ઓર્ડર પૂર્ણ કરવાના બાકી',
    'Show bookings': 'બુકિંગ બતાવો', 'Today': 'આજે', 'Upcoming': 'આગામી', 'To complete': 'પૂર્ણ કરવાના બાકી', 'Remaining payment': 'બાકી ચુકવણી', 'Completed': 'પૂર્ણ', 'Cancelled': 'રદ', 'All': 'બધા',
    'Search name, mobile, place or cartoon': 'નામ, મોબાઇલ, સ્થળ કે કાર્ટૂન શોધો', 'Search bookings': 'બુકિંગ શોધો', '1 booking': '1 બુકિંગ', '{0} bookings': '{0} બુકિંગ', '{0} remaining': '{0} બાકી',
    'Filter by date': 'તારીખ પ્રમાણે જુઓ', 'Filter by': 'કઈ તારીખ', 'Event date': 'ઈવેન્ટની તારીખ', 'Booking date': 'બુકિંગની તારીખ', 'From': 'ક્યારથી', 'To': 'ક્યાં સુધી',
    'Next 7 days': 'આવતા 7 દિવસ', 'This month': 'આ મહિનો', 'Clear dates': 'તારીખ કાઢી નાખો',

    // Booking list
    'Happening now': 'અત્યારે ચાલુ છે', 'Order completed': 'ઓર્ડર પૂર્ણ થયો', 'After midnight, {0}': 'મધરાત પછી, {0}', '1 hour': '1 કલાક', '{0} hours': '{0} કલાક', '0.5 hours': '30 મિનિટ', '30 minutes': '30 મિનિટ',
    '{0} for {1}': '{1} માટે {0}', 'Open map': 'નકશો ખોલો', 'Booked on {0}': '{0} ના રોજ બુક થયું', 'Booked on {0} by {1}': '{0} ના રોજ {1} દ્વારા બુક થયું', 'near {0}': '{0} પાસે',
    'Total': 'કુલ', 'Advance': 'એડવાન્સ', 'Advance, {0}': 'એડવાન્સ, {0}', 'Remaining': 'બાકી', 'Remaining, paid by {0}': 'બાકીની રકમ મળી ({0})', 'Helper charge, separate': 'હેલ્પર ચાર્જ, અલગ',
    'No refund': 'રિફંડ નથી', 'Refunded by {0}': 'રિફંડ આપ્યું ({0})', 'Refund to give': 'રિફંડ આપવાનું બાકી',
    'Advance proof': 'એડવાન્સનો પુરાવો', 'Payment proof': 'ચુકવણીનો પુરાવો', 'Refund proof': 'રિફંડનો પુરાવો', 'File': 'ફાઇલ',
    'Complete order': 'ઓર્ડર પૂર્ણ કરો', 'Give refund {0}': 'રિફંડ {0} આપો', 'Receive {0}': '{0} મેળવો', 'Edit': 'ફેરફાર કરો', 'Undo complete': 'ફરી ચાલુ કરો', 'Undo cancel': 'રદ પાછું ખેંચો', 'Cancel booking': 'બુકિંગ રદ કરો', 'Delete': 'કાઢી નાખો',
    'No match for “{0}”': '“{0}” માટે કંઈ મળ્યું નહીં', 'Check the spelling, or choose All to search every booking.': 'સ્પેલિંગ તપાસો, અથવા બધા બુકિંગમાં શોધવા "બધા" પસંદ કરો.',
    'No bookings in these dates': 'આ તારીખોમાં કોઈ બુકિંગ નથી', 'Change the dates, choose All, or clear the dates.': 'તારીખ બદલો, "બધા" પસંદ કરો, અથવા તારીખ કાઢી નાખો.',
    'No bookings yet': 'હજી કોઈ બુકિંગ નથી', 'Add your first booking and it will show here on the day of the event.': 'પહેલું બુકિંગ ઉમેરો. ઈવેન્ટના દિવસે તે અહીં દેખાશે.',
    'Next is {0} on {1} at {2}.': 'હવે પછી {0}, {1}, {2}.', 'There are no upcoming events either.': 'આગામી ઈવેન્ટ પણ નથી.',
    'No upcoming events': 'કોઈ આગામી ઈવેન્ટ નથી', 'Nothing to complete': 'પૂર્ણ કરવાનું કંઈ બાકી નથી', 'No payments remaining': 'કોઈ ચુકવણી બાકી નથી', 'No completed orders yet': 'હજી કોઈ ઓર્ડર પૂર્ણ થયો નથી', 'No cancelled bookings': 'કોઈ રદ બુકિંગ નથી',
    'New bookings with a future date show here.': 'આગળની તારીખના નવા બુકિંગ અહીં દેખાશે.',
    'When an event’s time is over it waits here until you press Complete order and add the payment details.': 'ઈવેન્ટનો સમય પૂરો થયા પછી, તમે "ઓર્ડર પૂર્ણ કરો" દબાવી ચુકવણીની વિગતો ઉમેરો ત્યાં સુધી તે અહીં રહે છે.',
    'Every active booking is fully paid.': 'બધા ચાલુ બુકિંગની પૂરી ચુકવણી થઈ ગઈ છે.', 'Orders show here only after you press Complete order and add the payment details.': 'તમે "ઓર્ડર પૂર્ણ કરો" દબાવી ચુકવણીની વિગતો ઉમેરો પછી જ ઓર્ડર અહીં દેખાશે.',
    'Bookings you cancel show here.': 'તમે રદ કરેલા બુકિંગ અહીં દેખાશે.',

    // Booking form
    'Edit booking': 'બુકિંગમાં ફેરફાર', 'Close': 'બંધ કરો', 'Save booking': 'બુકિંગ સેવ કરો', 'Saving': 'સેવ થઈ રહ્યું છે', 'Cartoon': 'કાર્ટૂન', 'Event': 'ઈવેન્ટ', 'Event type': 'ઈવેન્ટનો પ્રકાર', 'New event type': 'નવો પ્રકાર', 'Add new type': 'નવો પ્રકાર ઉમેરો', 'For example, School function': 'જેમ કે, સ્કૂલ ફંક્શન',
    'Choose': 'પસંદ કરો', 'Duration': 'કેટલા કલાક', 'Event time': 'ઈવેન્ટનો સમય', 'Part of the day': 'દિવસનો ભાગ', 'Hour': 'કલાક', 'Minutes': 'મિનિટ', '{0} to {1}': '{0} થી {1}', '(after midnight, {0})': '(મધરાત પછી, {0})',
    'Event address': 'ઈવેન્ટનું સરનામું', 'Building or apartment number': 'બિલ્ડિંગ અથવા એપાર્ટમેન્ટ નંબર', 'Area': 'વિસ્તાર', 'Nearby (optional)': 'નજીકનું સ્થળ (મરજિયાત)', 'For example, City Garden': 'જેમ કે, સિટી ગાર્ડન', 'City': 'શહેર', 'State (optional)': 'રાજ્ય (મરજિયાત)', 'Pincode (optional)': 'પિનકોડ (મરજિયાત)',
    'Customer': 'ગ્રાહક', 'Customer name': 'ગ્રાહકનું નામ', 'Mobile number': 'મોબાઇલ નંબર', 'Other mobile (optional)': 'બીજો મોબાઇલ (મરજિયાત)', '10 digits, correct': '10 આંકડા, બરાબર છે', '{0} of 10 digits': '10 માંથી {0} આંકડા',
    'Payment': 'ચુકવણી', 'Total amount (₹)': 'કુલ રકમ (₹)', 'Do you need a helper?': 'હેલ્પર જોઈએ છે?', 'No': 'ના', 'Yes': 'હા', 'Helper charge (₹), kept separate from the total': 'હેલ્પર ચાર્જ (₹), કુલ રકમથી અલગ',
    'Advance amount (₹)': 'એડવાન્સ રકમ (₹)', 'Advance paid by': 'એડવાન્સ કેવી રીતે મળ્યું', 'Advance payment proof (optional)': 'એડવાન્સ ચુકવણીનો પુરાવો (મરજિયાત)', 'Screenshot, JPG, PNG, PDF or Word file': 'સ્ક્રીનશોટ, JPG, PNG, PDF અથવા Word ફાઇલ',
    'Remaining: total {0} − advance {1}': 'બાકી: કુલ {0} − એડવાન્સ {1}', 'Not received yet': 'હજી મળી નથી', 'Received by {0}': 'મળી ગઈ ({0})', '1 field to fix': '1 વિગત સુધારો', '{0} fields to fix': '{0} વિગતો સુધારો',
    'Close without saving?': 'સેવ કર્યા વગર બંધ કરવું છે?', 'The details you entered will be lost.': 'તમે ભરેલી વિગતો જતી રહેશે.', 'Close without saving': 'સેવ કર્યા વગર બંધ કરો', 'Keep editing': 'ભરવાનું ચાલુ રાખો',

    // What needs fixing
    'Choose the booking date.': 'બુકિંગની તારીખ પસંદ કરો.', 'Choose the event date.': 'ઈવેન્ટની તારીખ પસંદ કરો.', 'Choose the event time.': 'ઈવેન્ટનો સમય પસંદ કરો.', 'Choose the duration.': 'કેટલા કલાક તે પસંદ કરો.', 'Choose or add an event type.': 'ઈવેન્ટનો પ્રકાર પસંદ કરો અથવા ઉમેરો.',
    'Enter the building or apartment number.': 'બિલ્ડિંગ અથવા એપાર્ટમેન્ટ નંબર લખો.', 'Enter the area.': 'વિસ્તાર લખો.', 'Enter the city.': 'શહેર લખો.', 'Pincode must be 6 digits, or leave it empty.': 'પિનકોડ 6 આંકડાનો હોવો જોઈએ, અથવા ખાલી રાખો.', 'Choose at least one cartoon.': 'ઓછામાં ઓછું એક કાર્ટૂન પસંદ કરો.', 'Enter the customer name.': 'ગ્રાહકનું નામ લખો.',
    'Mobile number must be 10 digits. This has {0}.': 'મોબાઇલ નંબર 10 આંકડાનો હોવો જોઈએ. આમાં {0} છે.', 'Mobile number must start with 6, 7, 8 or 9.': 'મોબાઇલ નંબર 6, 7, 8 અથવા 9 થી શરૂ થવો જોઈએ.',
    'Enter the total amount.': 'કુલ રકમ લખો.', 'Enter the helper charge, or 0 if it is free.': 'હેલ્પર ચાર્જ લખો, અથવા મફત હોય તો 0.', 'Enter the advance, or 0 if none was paid.': 'એડવાન્સ લખો, અથવા ન મળ્યું હોય તો 0.', 'The advance is more than the total amount.': 'એડવાન્સ કુલ રકમ કરતાં વધારે છે.', 'The refund is more than the customer paid.': 'રિફંડ ગ્રાહકે ચૂકવેલી રકમ કરતાં વધારે છે.', 'Choose how the advance was paid.': 'એડવાન્સ કેવી રીતે મળ્યું તે પસંદ કરો.',

    // Payments, completing and cancelling
    'Booking saved': 'બુકિંગ સેવ થયું', 'Booking cancelled': 'બુકિંગ રદ થયું', 'Send confirmation': 'કન્ફર્મેશન મોકલો', 'Send thank you': 'આભાર સંદેશ મોકલો', 'Send cancellation': 'રદ થયાનો સંદેશ મોકલો', 'Not now': 'હમણાં નહીં',
    'Send the confirmation to {0} on WhatsApp?': '{0} ને WhatsApp પર કન્ફર્મેશન મોકલવું છે?', 'Send a thank you message to {0} on WhatsApp?': '{0} ને WhatsApp પર આભાર સંદેશ મોકલવો છે?', 'Send the cancellation to {0} on WhatsApp?': '{0} ને WhatsApp પર રદ થયાનો સંદેશ મોકલવો છે?',
    'Remaining payment from {0}.': '{0} તરફથી બાકી ચુકવણી.', 'Save payment': 'ચુકવણી સેવ કરો', 'Payment saved': 'ચુકવણી સેવ થઈ', 'How was it paid?': 'કેવી રીતે ચૂકવ્યું?',
    'Complete this order?': 'આ ઓર્ડર પૂર્ણ કરવો છે?', 'advance {0} by {1}': 'એડવાન્સ {0} ({1})', 'remaining {0} by {1}': 'બાકીના {0} ({1})', '{0} has paid in full: {1}.': '{0} એ પૂરી ચુકવણી કરી છે: {1}.',
    '{0} has {1} remaining. Add the payment details to complete the order.': '{0} પાસેથી {1} લેવાના બાકી છે. ઓર્ડર પૂર્ણ કરવા ચુકવણીની વિગતો ઉમેરો.', 'How was the remaining {0} paid?': 'બાકીના {0} કેવી રીતે ચૂકવ્યા?',
    'Cancel this booking?': 'આ બુકિંગ રદ કરવું છે?', 'You can undo this from the Cancelled list.': '"રદ" યાદીમાંથી તમે આ પાછું ખેંચી શકો છો.', 'Nothing was paid.': 'કોઈ ચુકવણી થઈ નથી.', 'Keep booking': 'બુકિંગ રાખો',
    'Does the {0} need a refund?': '{0}નું રિફંડ આપવાનું છે?', 'Yes, full {0} {1}': 'હા, પૂરું {0} {1}', 'Yes, part of it': 'હા, અમુક રકમ', 'Refund amount (₹)': 'રિફંડની રકમ (₹)', 'How was the refund paid?': 'રિફંડ કેવી રીતે આપ્યું?', 'Not given yet': 'હજી આપ્યું નથી',
    'Choose if a refund is needed.': 'રિફંડ આપવાનું છે કે નહીં તે પસંદ કરો.', 'Enter a refund from ₹1 to {0}.': '₹1 થી {0} સુધીનું રિફંડ લખો.', 'Choose how it was paid.': 'કેવી રીતે ચૂકવ્યું તે પસંદ કરો.',
    'Refund to {0}.': '{0} ને રિફંડ.', 'Save refund': 'રિફંડ સેવ કરો', 'Refund saved': 'રિફંડ સેવ થયું', 'Go back': 'પાછા જાઓ', 'Payment proof (optional)': 'ચુકવણીનો પુરાવો (મરજિયાત)',
    'Make this booking active again?': 'આ બુકિંગ ફરી ચાલુ કરવું છે?', '{0} was already refunded, so the paid amount will change from {1} to {2}.': '{0} રિફંડ આપી દીધું છે, એટલે ચૂકવેલી રકમ {1} થી બદલાઈને {2} થશે.', 'Make active': 'ચાલુ કરો', 'Booking is active again': 'બુકિંગ ફરી ચાલુ થયું', 'Order is open again': 'ઓર્ડર ફરી ચાલુ થયો',
    'Delete this booking for good?': 'આ બુકિંગ કાયમ માટે કાઢી નાખવું છે?', 'The record for {0} will be removed. This cannot be undone.': '{0} નો રેકોર્ડ કાઢી નાખવામાં આવશે. આ પાછું લાવી શકાશે નહીં.', 'Keep it': 'રહેવા દો', 'Booking deleted': 'બુકિંગ કાઢી નાખ્યું',

    // Files
    '{0} could not be opened. Choose a JPG or PNG picture.': '{0} ખૂલી નહીં. JPG અથવા PNG ફોટો પસંદ કરો.', '{0} is too big. PDF and Word files can be up to 700 KB. A screenshot of it will also work.': '{0} બહુ મોટી છે. PDF અને Word ફાઇલ 700 KB સુધીની હોઈ શકે. તેનો સ્ક્રીનશોટ પણ ચાલશે.', '{0} cannot be added. Use JPG, PNG, PDF or Word.': '{0} ઉમેરી શકાતી નથી. JPG, PNG, PDF અથવા Word વાપરો.',
    'Add up to 5 files at a time.': 'એક વખતમાં 5 ફાઇલ સુધી ઉમેરો.', 'This file is not available on this device.': 'આ ફાઇલ આ ડિવાઇસ પર નથી.',

    // Contact
    'Contact': 'સંપર્ક', 'Name': 'નામ', 'Menu': 'મેનુ', 'Instagram': 'ઇન્સ્ટાગ્રામ', 'Not added yet': 'હજી ઉમેર્યું નથી', 'Edit contact details': 'સંપર્ક વિગતો બદલો', 'Send these details on WhatsApp': 'આ વિગતો WhatsApp પર મોકલો', 'Leave it empty to choose a contact in WhatsApp.': 'WhatsApp માંથી સંપર્ક પસંદ કરવા ખાલી રાખો.', 'Send on WhatsApp': 'WhatsApp પર મોકલો',
    'Contact details': 'સંપર્ક વિગતો', 'Contact numbers': 'સંપર્ક નંબર', 'Put a comma between two numbers': 'બે નંબર વચ્ચે અલ્પવિરામ (,) મૂકો', 'Email (optional)': 'ઈમેલ (મરજિયાત)', 'Menu (optional)': 'મેનુ (મરજિયાત)', 'Leave it empty to send the list of cartoons': 'કાર્ટૂનની યાદી મોકલવા ખાલી રાખો', 'Instagram ID': 'ઇન્સ્ટાગ્રામ ID', 'Save details': 'વિગતો સેવ કરો', 'Details saved': 'વિગતો સેવ થઈ',
    'Enter the contact name.': 'સંપર્કનું નામ લખો.', 'Enter a contact number.': 'સંપર્ક નંબર લખો.', 'Enter a full email address, or leave it empty.': 'પૂરું ઈમેલ સરનામું લખો, અથવા ખાલી રાખો.', 'Enter the Instagram ID, for example jalsoevent.': 'ઇન્સ્ટાગ્રામ ID લખો, જેમ કે jalsoevent.',

    // Cartoons
    'Add a cartoon': 'કાર્ટૂન ઉમેરો', 'Add cartoon': 'કાર્ટૂન ઉમેરો', 'Edit {0}': '{0} માં ફેરફાર', 'Save cartoon': 'કાર્ટૂન સેવ કરો', 'Stop editing': 'ફેરફાર બંધ કરો', 'Photo': 'ફોટો', 'Photo preview': 'ફોટો', 'A standing photo works best. It is cropped to fit.': 'ઊભો ફોટો સૌથી સારો રહેશે. તે માપસર કાપવામાં આવશે.',
    'Hidden from new bookings and the menu': 'નવા બુકિંગ અને મેનુમાં છુપાવેલું', 'Hide': 'છુપાવો', 'Show': 'બતાવો', '{0} hidden': '{0} છુપાવ્યું', '{0} is back': '{0} ફરી દેખાશે', '{0} added': '{0} ઉમેર્યું', 'Cartoon saved': 'કાર્ટૂન સેવ થયું',
    'Enter the cartoon name.': 'કાર્ટૂનનું નામ લખો.', 'There is already a cartoon called {0}.': '{0} નામનું કાર્ટૂન પહેલેથી છે.', 'Choose a photo.': 'ફોટો પસંદ કરો.',

    // Users
    'Add a user': 'યુઝર ઉમેરો', 'Add user': 'યુઝર ઉમેરો', 'Password (8 or more characters)': 'પાસવર્ડ (8 કે વધુ અક્ષર)', 'Role': 'ભૂમિકા', 'Staff: log and edit bookings': 'સ્ટાફ: બુકિંગ નોંધે અને બદલે', 'Admin: also users, backup, delete': 'એડમિન: યુઝર, બેકઅપ અને કાઢી નાખવાનું પણ',
    'No access': 'પ્રવેશ નથી', 'Admin': 'એડમિન', 'Staff': 'સ્ટાફ', 'You': 'તમે', 'Remove access': 'પ્રવેશ બંધ કરો', 'Give access': 'પ્રવેશ આપો', 'Remove access for {0}?': '{0} નો પ્રવેશ બંધ કરવો છે?', 'They will not be able to sign in or see bookings. Bookings they added stay.': 'તેઓ સાઇન ઇન કરી શકશે નહીં કે બુકિંગ જોઈ શકશે નહીં. તેમણે ઉમેરેલા બુકિંગ રહેશે.', 'Keep access': 'પ્રવેશ રાખો', 'Access removed': 'પ્રવેશ બંધ કર્યો', 'Access given': 'પ્રવેશ આપ્યો', '{0} can now sign in': '{0} હવે સાઇન ઇન કરી શકે છે',
    'The user was not added. Try again.': 'યુઝર ઉમેરાયો નહીં. ફરી પ્રયાસ કરો.', 'Enter the name.': 'નામ લખો.', 'Enter a full email address.': 'પૂરું ઈમેલ સરનામું લખો.', 'Use a password of at least 8 characters.': 'ઓછામાં ઓછા 8 અક્ષરનો પાસવર્ડ રાખો.', 'This email already has an account.': 'આ ઈમેલનું એકાઉન્ટ પહેલેથી છે.', 'Use a stronger password.': 'વધુ મજબૂત પાસવર્ડ રાખો.',

    // Language
    'Website': 'વેબસાઇટ', 'WhatsApp messages to customers': 'ગ્રાહકોને WhatsApp સંદેશ', 'The website language changes for every user.': 'વેબસાઇટની ભાષા બધા યુઝર માટે બદલાશે.', 'Save language': 'ભાષા સેવ કરો', 'Language saved': 'ભાષા સેવ થઈ',

    // Backup
    'Download a backup regularly and keep it private. It holds customer details. Payment files are not included in the backup.': 'નિયમિત બેકઅપ ડાઉનલોડ કરો અને ખાનગી રાખો. તેમાં ગ્રાહકોની વિગતો છે. ચુકવણીની ફાઇલો બેકઅપમાં આવતી નથી.',
    'Download backup': 'બેકઅપ ડાઉનલોડ કરો', 'Restore backup': 'બેકઅપ પાછું લાવો', 'Download PDF': 'PDF ડાઉનલોડ કરો', 'A table of your bookings to read or print. To restore bookings later, also use Download backup.': 'વાંચવા કે પ્રિન્ટ કરવા માટે બુકિંગનું ટેબલ. પછી બુકિંગ પાછા લાવવા માટે "બેકઅપ ડાઉનલોડ કરો" પણ વાપરો.',
    'Which bookings': 'કયા બુકિંગ', 'All bookings': 'બધા બુકિંગ', 'Which dates': 'કઈ તારીખો', 'All dates': 'બધી તારીખો', 'Last 7 days': 'છેલ્લા 7 દિવસ', 'Last 30 days': 'છેલ્લા 30 દિવસ', 'Use the': 'કઈ તારીખ પ્રમાણે', 'Select all': 'બધા પસંદ કરો', 'Choose dates': 'તારીખ પસંદ કરો', 'From {0}': '{0} થી', 'Up to {0}': '{0} સુધી', 'Tick at least one kind of booking.': 'ઓછામાં ઓછો એક પ્રકાર પસંદ કરો.', 'Choose a From or To date.': 'શરૂઆતની અથવા અંતની તારીખ પસંદ કરો.',
    '1 booking in the PDF': 'PDF માં 1 બુકિંગ', '{0} bookings in the PDF': 'PDF માં {0} બુકિંગ', 'No bookings match. Change the choices above.': 'કોઈ બુકિંગ મળ્યું નહીં. ઉપરની પસંદગી બદલો.', 'Making the PDF': 'PDF બની રહી છે', 'PDF ready': 'PDF તૈયાર છે', 'The PDF could not be made. Try again.': 'PDF બની નહીં. ફરી પ્રયાસ કરો.',
    'No.': 'ક્રમ', 'Address': 'સરનામું', 'Helper': 'હેલ્પર', 'Status': 'સ્થિતિ', 'Not paid': 'બાકી', 'Paid, {0}': 'મળી, {0}', 'Booked {0}': 'બુકિંગ {0}', 'Made on {0}': 'બનાવ્યું {0}', 'Page {0} of {1}': 'પાનું {0} / {1}',
    'Total {0}': 'કુલ {0}', 'Received {0}': 'મળેલ {0}', 'Still to collect {0}': 'લેવાના બાકી {0}', 'Refunded {0}': 'રિફંડ આપ્યું {0}', 'Refund still to give {0}': 'રિફંડ આપવાનું બાકી {0}', 'Cancelled bookings are not counted in the total, received and to collect amounts.': 'રદ થયેલા બુકિંગ કુલ, મળેલ અને બાકી રકમમાં ગણ્યા નથી.',
    'Download for Excel': 'Excel માટે ડાઉનલોડ કરો', 'This is not a Jalso backup': 'આ જલસોનું બેકઅપ નથી', 'Choose the .json file you got from Download backup.': '"બેકઅપ ડાઉનલોડ કરો" માંથી મળેલી .json ફાઇલ પસંદ કરો.', 'OK': 'બરાબર',
    'Nothing to restore': 'પાછું લાવવા જેવું કંઈ નથી', 'This backup has no usable bookings.': 'આ બેકઅપમાં કોઈ ઉપયોગી બુકિંગ નથી.', 'Restore 1 booking?': '1 બુકિંગ પાછું લાવવું છે?', 'Restore {0} bookings?': '{0} બુકિંગ પાછા લાવવા છે?',
    'Bookings already here are kept. If the same booking is in both, the backup version replaces it.': 'અહીંના બુકિંગ રહેશે. એક જ બુકિંગ બંનેમાં હોય તો બેકઅપવાળું રહેશે.', '1 damaged booking will be skipped.': '1 ખરાબ બુકિંગ છોડી દેવાશે.', '{0} damaged bookings will be skipped.': '{0} ખરાબ બુકિંગ છોડી દેવાશે.', 'Restore': 'પાછું લાવો', 'Backup restored': 'બેકઅપ પાછું આવ્યું',

    // Problems
    'Something went wrong. Reload the page and try again.': 'કંઈક ખોટું થયું. પેજ ફરી ખોલીને પ્રયાસ કરો.', 'Something went wrong ({0}). Try again.': 'કંઈક ખોટું થયું ({0}). ફરી પ્રયાસ કરો.', 'Not saved. Try again.': 'સેવ થયું નહીં. ફરી પ્રયાસ કરો.', 'The site could not start. Reload the page.': 'સાઇટ શરૂ થઈ નહીં. પેજ ફરી ખોલો.', 'The site did not load fully. Reload the page.': 'સાઇટ પૂરી લોડ થઈ નહીં. પેજ ફરી ખોલો.',
    'This browser is blocking storage. Turn off private browsing or use another browser.': 'આ બ્રાઉઝર ડેટા સેવ કરવા દેતું નથી. પ્રાઇવેટ મોડ બંધ કરો અથવા બીજું બ્રાઉઝર વાપરો.', 'The saved test data could not be read.': 'સેવ કરેલો ટેસ્ટ ડેટા વાંચી શકાયો નહીં.', 'Not saved. This browser could not store the data.': 'સેવ થયું નહીં. આ બ્રાઉઝર ડેટા રાખી શક્યું નહીં.', 'Not saved. Test mode has room for only a few files in this browser.': 'સેવ થયું નહીં. ટેસ્ટ મોડમાં આ બ્રાઉઝરમાં થોડી જ ફાઇલો રહી શકે છે.', 'Open the site with its https link to sign in.': 'સાઇન ઇન કરવા સાઇટ તેની https લિંકથી ખોલો.',
    'An admin account already exists. Sign in instead.': 'એડમિન એકાઉન્ટ પહેલેથી છે. સાઇન ઇન કરો.', 'The email or password is not correct.': 'ઈમેલ અથવા પાસવર્ડ ખોટો છે.', 'This account no longer has access. Ask the admin.': 'આ એકાઉન્ટનો પ્રવેશ બંધ છે. એડમિનને પૂછો.', 'This account does not have access. Ask the admin.': 'આ એકાઉન્ટને પ્રવેશ નથી. એડમિનને પૂછો.', 'Your account is not allowed to do this. Ask the admin.': 'તમારા એકાઉન્ટને આ કરવાની મંજૂરી નથી. એડમિનને પૂછો.',
    'Too many attempts. Wait a few minutes, then try again.': 'ઘણા બધા પ્રયાસ થયા. થોડી મિનિટ રાહ જોઈને ફરી પ્રયાસ કરો.', 'No internet connection. Check it, then try again.': 'ઇન્ટરનેટ નથી. તપાસીને ફરી પ્રયાસ કરો.', 'No reply from the database yet. Check the internet and look at the list before saving again.': 'ડેટાબેઝ તરફથી હજી જવાબ નથી. ફરી સેવ કરતાં પહેલા ઇન્ટરનેટ અને યાદી તપાસો.'
  };

  // Turns "{0} added" into a pattern, so finished sentences can be translated too. Longest first.
  const patterns = Object.keys(GU).filter(k => k.includes('{0}') && !['{0} for {1}', '{0} to {1}', '{0}, admin', '{0} remaining'].includes(k))
    .map(k => ({ k, len: k.replace(/\{\d\}/g, '').length, re: new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(.+?)') + '$') }))
    .sort((a, b) => b.len - a.len);
  const has = k => Object.prototype.hasOwnProperty.call(GU, k);
  const put = (s, args) => s.replace(/\{(\d)\}/g, (_, i) => args[i]);

  // Fills a sentence: fill('gu', '{0} added', 'Panda').
  const fill = (lang, key, ...args) => put(lang === 'gu' && has(key) ? GU[key] : key, args);

  // Translates a finished English sentence. Text it does not know is returned unchanged.
  function tr(lang, text) {
    if (lang !== 'gu' || typeof text !== 'string' || !text) return text;
    if (has(text)) return GU[text];
    for (const p of patterns) {
      const m = p.re.exec(text);
      if (m) return put(GU[p.k], m.slice(1).map(x => (has(x) ? GU[x] : x)));
    }
    return text;
  }

  const api = { GU, tr, fill };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JalsoI18n = api;
})(this);
