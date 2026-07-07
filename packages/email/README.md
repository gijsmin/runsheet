# @runsheet/email

Transactional emails use React Email v6 via the unified `react-email` package.
The package also exports `@runsheet/email/attendee-renderer` for dynamic attendee
template emails used by API/worker flows.

## Preview

- `pnpm --filter @runsheet/email preview` starts React Email preview on port 3030.
- `pnpm --filter @runsheet/email preview:build` builds the preview app.
- `pnpm --filter @runsheet/email export-html` exports static HTML fixtures.
- `pnpm --filter @runsheet/email visual` exports HTML and screenshots.

## Manual validation

- Preview changed templates locally.
- Send through the capture provider, or through Resend only when using a safe test recipient.
- Check Gmail, Apple Mail, Outlook, and mobile when layout or shared components change.
- Confirm dark-mode readability, production image URLs, footer legal copy, preferences link, and unsubscribe link behavior.
