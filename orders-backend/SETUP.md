# Switch on order tracking

Every website order becomes a row in your own Google Sheet. You change the
status from a dropdown and the customer sees it on the Track order page. It is free.

1. Go to https://sheets.new and name the sheet "SparkUpp orders".
2. Open **Extensions > Apps Script**. Delete what is there, paste in all of `Code.gs`, and save.
3. Pick **setup** in the function dropdown and press **Run**. Allow the permissions it asks for.
4. Press **Deploy > New deployment**, choose **Web app**, and set:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Copy the web app URL (it ends in `/exec`) into `ORDERS_URL` in `src/site/config.ts`.
6. Run `npm run deploy` to publish the site.

**Day to day:** a new order arrives as "Received". Check it against the WhatsApp or
Instagram message before you change it to "Confirmed", because anyone can submit the
form and the total in the sheet comes from the customer's browser.

Keep the sheet private. It holds names, phone numbers and addresses. "Anyone" in
step 4 only lets the website add orders and look up a status; it does not share the sheet.

If you edit `Code.gs` later: **Deploy > Manage deployments > Edit > New version**.
