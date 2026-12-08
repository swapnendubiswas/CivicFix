# CivicFix

**Report. Track. Improve Your City.**

CivicFix is a community-powered civic issue reporting platform. Residents can create accounts, report local public-infrastructure issues with a map pin and optional photo, follow status history, comment, and support reports. Administrators can review reports and publish status updates.

**Designed & developed by Swapno Labs — Swapno (Swapnendu Biswas).**

## Important: live backend, not a demo

This project intentionally contains **no seeded users, fake complaints, mock statistics, or simulated admin actions**. It is a real application frontend connected to Supabase. To make it live, connect a Supabase project and deploy the frontend. Until those credentials are configured, CivicFix displays a setup guide rather than pretending to be operational.

## Included

- Responsive citizen portal with mobile bottom navigation
- Email/password account registration and sign-in
- Email-confirmation-compatible Supabase Auth flow
- Citizen dashboard and personal report history
- Report creation with category, description, locality/address, map pin and optional photo
- OpenStreetMap map picker, report map and map markers
- Unique CivicFix reference IDs generated in PostgreSQL
- Report status tracking and automatic status history
- Community comments and one-vote-per-user support
- Admin console with report filtering and status updates
- PostgreSQL schema, indexes, triggers, row-level security policies and photo-storage policies
- Vercel SPA rewrite and environment-variable template

## Stack

- React 18 + Vite
- Supabase Auth, PostgreSQL and Storage
- Leaflet + OpenStreetMap
- Recharts dependency available for future reporting analytics
- Lucide icons
- Vercel hosting

## 1. Create the Supabase backend

1. Create a project at [Supabase](https://supabase.com/dashboard).
2. Open **SQL Editor → New query**.
3. Copy and run the complete contents of `supabase/schema.sql`.
4. Open **Project Settings → API** (or API Keys) and copy the Project URL and anon/publishable key. Never use the `service_role` / secret key in a browser app.
5. In **Authentication → URL Configuration**, add your local and deployed URLs to the Site URL / Redirect URLs. For example:
   - `http://localhost:5173/**`
   - `https://YOUR-VERCEL-DOMAIN.vercel.app/**`
6. Configure email delivery and confirmation settings in Supabase Auth before opening registration to the public. For a public launch, use a verified SMTP provider and your own sender domain.

The SQL creates the tables, indexes, profile-on-signup trigger, reference generator, status-history trigger, row-level security policies and `report-photos` storage bucket. Photo uploads are restricted to each signed-in user's own UUID folder. Public read access applies only to the report photo bucket because report photos are displayed on community report pages.

## 2. Configure the app

From the project directory:

```bash
npm install
cp .env.example .env
```

Set the values in `.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
```

Then run locally:

```bash
npm run dev
```

Open `http://localhost:5173`.

## 3. Create the first administrator

1. Register your own account through the app.
2. Confirm the email address if email confirmation is enabled.
3. In Supabase SQL Editor, run this statement after replacing the email:

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id
  and u.email = 'YOUR_ADMIN_EMAIL';
```

4. Sign out and sign back in. The **Admin console** link will appear.

Admin privileges are checked by PostgreSQL row-level security. Hiding the admin link in the UI is not the security boundary.

## 4. Deploy to Vercel

1. Push this project to a GitHub repository.
2. In Vercel, import the repository.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel → Project → Settings → Environment Variables for Production, Preview and Development as needed.
5. Deploy, then add the final Vercel domain to Supabase Auth's allowed redirect URLs.

`vercel.json` includes the SPA rewrite so direct links such as `/reports/:id` work after deployment.

## 5. Before a public civic launch

This is a deployable working application foundation, but a real public service also needs an accountable operating organisation. Before inviting the public:

- Assign a trusted administrator who is authorised to process reports. The app does not automatically send a complaint to a municipal authority.
- Configure verified email delivery, backups, monitoring and a support/contact process.
- Publish a privacy policy and terms that explain who can see reports and photos, retention, moderation and how to request removal.
- Establish a process for handling abuse, duplicate reports, misleading photos, personal information and urgent hazards.
- Add the relevant municipal/ward authority contacts and escalation procedure for the service area.
- Do not use CivicFix for emergencies. Contact local emergency services for immediate danger.
- Review Supabase usage limits, storage costs, rate limits and security settings for the expected traffic.

## Data and privacy notes

- User accounts are managed by Supabase Auth. The app does not store passwords itself.
- Profile records contain a display name and role only; email addresses remain in Supabase Auth.
- Signed-in users can read community reports, comments, votes and status history. A report includes its public description, locality/address, map coordinates and optional photo.
- The UI tells users not to include personal or sensitive information in report descriptions or comments.
- Public report photos are served from a public bucket to allow community viewing. Do not upload images containing private information, faces, number plates or documents unless you have a lawful basis and consent.
- Only administrators can change report status or delete report records under the supplied policies. Users can only create their own reports, comments and votes.
- The supplied SQL does not create an anonymous public complaint endpoint. Users must sign in to use the portal.

## Project ownership

Footer and landing-page credits identify **Swapno Labs** and **Swapno (Swapnendu Biswas)** as creator. Update the attribution only if you choose to transfer or co-brand the project.

## Licence

All rights reserved © Swapno Labs. This repository is provided for the project owner's use. Third-party packages retain their respective licences.
