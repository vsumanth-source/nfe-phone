NFE BILLING - PHONE APP
=======================

What it is
  An app for your phone that makes the same GST invoice PDF as the PC app.
  - Customers and items: copied from the PC app (you import them).
  - Bills: made and kept on the phone only.
  - Works without internet after the first time you open it.
  - Share the invoice PDF to WhatsApp, email, Drive or a printer.


STEP 1 - Put the app online (free, once)
  Phones only let a web app install and work offline when it is opened from a
  secure (https) link. The app itself holds no customer data, so it is fine to
  host it publicly.

  Easy way - GitHub Pages:
    1. Make a free account at github.com and create a new repository
       (any name, for example "nfe-phone"). Set it to Public.
    2. Click "Add file" > "Upload files". Drag in ALL the files from this folder
       (not the folder itself, the files inside). Click "Commit changes".
    3. Open Settings > Pages. Under "Branch" pick "main" and "/ (root)", Save.
    4. After a minute your link appears:  https://YOURNAME.github.io/nfe-phone/

  (Netlify, Cloudflare Pages or any other static web host works the same way:
   upload the files, get an https link.)


STEP 2 - Install it on the phone
  Open your link in Chrome on the phone, tap the three dots menu, then
  "Install app" (or "Add to Home screen"). An NFE Billing icon appears.
  On an iPhone use Safari: Share button > "Add to Home Screen".


STEP 3 - First time on the phone
  1. Create a password for the phone. It is saved only on that phone.
  2. More > Import customers & items. Pick customers.json and items.json
     (both at once). On the PC they are in:
        Documents\NFE Billing\Invoice History\System Files
     That folder is hidden - in File Explorer, turn on View > Show > Hidden items.
     Send the two files to the phone (WhatsApp, email, USB...).
     The old Customers.csv and items.csv work too.
  3. More > Settings: check the invoice number prefix (default NFE-M-).
     Keep it different from the PC app's "NFE-" so two bills never share a number.

  When you add customers or items on the PC, import the files again.
  Importing only replaces those two lists. Your bills are never touched.


BACK UP YOUR BILLS
  The bills exist only on the phone. If the phone is lost, or its browser data
  is cleared, they are gone. Every week or so:
     More > Backup & restore > Back up now
  and send the file to WhatsApp, email or Drive. To restore on a new phone:
  open the app, create a password, then More > Backup & restore > Choose a backup file.


UPDATING THE APP LATER
  Upload the changed files to the same place. Also change the number in sw.js
  (const CACHE = 'nfe-phone-v1') to v2, v3 ... so phones pick up the new version.


WANT A REAL .APK FILE?
  Once the app has its https link, go to pwabuilder.com, paste the link and
  choose Android. It makes an Android package from this same app.
