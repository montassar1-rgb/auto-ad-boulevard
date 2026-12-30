<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
## Project rules

- Analytics reads its public ID from advertising settings; only admins update it. Why: changes persist without deployment.

- The default build stays on Lovable's Cloudflare preset; `build:node` is the opt-in Node build for `.output`: Nitro's `node-middleware` handler plus a starter written by `scripts/node-entry.mjs` that calls `http.createServer().listen()` itself and copies only the public backend URL and publishable key. Why: external Node hosting must not change Lovable deployment, and managed hosts only detect a plain `listen()`.
- Mobile app download links use a singleton Cloud row, public reads and admin-only updates through the browser client; blank links mean coming soon. Why: the homepage and administration must share persistent links without claiming an unavailable app exists.

- Listings, profiles and photos are read and written from the browser Supabase client under RLS; no server functions. Why: every rule is enforced in the database, so one path stays simple.
- A listing's seller type and name are set by a database trigger from the seller's profile, never trusted from the client. Why: a private seller must not pass as a garage.
- Listing photos live in the private `listing-photos` bucket and listings store long-lived signed URLs. Why: the workspace blocks public buckets.
- Photos added to `listings.images` or `service_listings.images` must be signed `listing-photos` links in the ad owner's folder (the admin's own folder too), enforced by the `enforce_owned_listing_photos` trigger; images already on a row are kept. Why: every image link is public, so a member could otherwise show another seller's photo.
- Blog posts and new-car pages are public to read; only users with the `admin` role in `user_roles` (checked by `has_role` in RLS) can write them. Why: the site owner alone publishes this content.
- All interface copy and AI comparison summaries are in French; preserve stored data values, existing URLs and user-authored content. Why: the owner chose a French-only interface without changing records or public links.
- New cars reference the protected dealerships directory by name; require an explicit dealership on insert and filter by the stored association, never infer it from the brand at read time. Why: a dealership's catalog must match the administrator's assignment.
- A listing's status (pending, active, sold, rejected, suspended) is governed by the `set_listing_seller` trigger: sellers always insert as pending, may mark an active listing sold, and putting a sold one back sends it to pending; the admin role decides everything else. Why: nothing reaches the public without the owner's validation.
- Account suspension lives in `suspended_accounts` (admin-only writes), never on `profiles`; profiles are owner-only under RLS, so the admin lists, edits and reads a seller's phone through the `admin_list_accounts`, `admin_update_account` and `admin_account_phone` RPCs, and the listing/service snapshot triggers are `SECURITY DEFINER`. Why: users can edit their own profile row, e-mails live outside the public tables, and the admin must not read private profile details such as a full address.
- The professionals directory uses a narrowly scoped public RPC over profiles; private profiles stay owner/admin-only and suspended professionals and those without an admin-written row in `approved_professionals` are excluded, and only an approved, non-suspended `garage` account may upload to `professional-logos`. Why: public business contact details must not expose private seller accounts.

- New-car versions are entered manually in the admin; no automobile.tn URL import or related server function. Why: the site owner removed external imports.
- New-car comparison summaries use `streamResponse` in a sign-in-protected (`requireSupabaseAuth`) server function with two or three public version IDs, reread through the publishable client; missing specs stay "Non renseigné". Why: AI must never invent vehicle data or receive visitor prompts, and anonymous callers must not spend AI credits; sayara.tn calls Cloud `/api/public/comparison-summary` (no AI key on Hostinger).
- Export sellers are a third account type (`export`) on `profiles` with a `country`; their listings live in `listings` and the `set_listing_seller` trigger copies the origin country from the profile and forces condition `occasion` and currency `TND` for every other seller. Export sellers, like professionals, need an admin-written `approved_professionals` row before listing (trigger `require_approved_listing_professional`). Local used-car queries exclude `seller_type = export`. Why: export cars have their own section and their origin, condition and currency must not be spoofed.

- Internal messaging uses browser Cloud queries under participant-only RLS; conversation creation derives the seller from an active listing in a narrowly scoped RPC, and messages are immutable. Why: visitors must not spoof recipients or read another conversation.

- Charging stations live in Lovable Cloud with public reads and admin-only RLS writes through the browser client. Why: the admin edits what visitors see.

- New-car reviews use browser Cloud queries under RLS; author snapshots and immutable targets are enforced by a trigger (the author type is professional only with an `approved_professionals` row, otherwise `particulier`), reports stay reporter/admin-only, and replies must reference a root comment on the same model/version, enforced by the trigger; legacy ratings are unused. Why: public reviews must not expose private profiles or trust client-provided authors.

- Advertising uses browser Cloud queries with admin-only updates; imported AdSense snippets supply identifiers only, never executable HTML. Google ads require the published host and Google CMP permission; partner banners use HTTPS links. Why: advertising configuration must not become script injection or private-page ad inventory.

- A listing with `phone_visible = false` stores an empty `phone` (blanked by `set_listing_seller`, enforced by a check constraint); edit forms repropose the seller's profile number. Why: every listing column is publicly readable, so hiding in the UI alone leaks the number.
- After signup, only the admin role may change `profiles.account_type` or `country` (trigger `protect_profile_account_type`); member forms never send them. Why: a private seller must not promote themselves to professional or export.

- SSR query data reaches the browser through `setupRouterSsrQueryIntegration` in `src/router.tsx`; queries have a default `staleTime`, so every write invalidates the keys it touches. Why: otherwise the page blanks and refetches on load.
- Uploads pass through `compressPhoto`; list queries select `LISTING_CARD_COLUMNS`, not `*`. Why: heavy photos and unused columns slow lists.

- Public pages build their head with `seoHead` (`src/lib/seo.ts`); `SITE_URL` is the fixed base for canonical, og:url, JSON-LD and the sitemap; canonical on leaf routes only. Why: one public address, never the request host.
- Car listings link as `listingParam` (slug + database-assigned `listings.ref`), read with `listingKeyFromParam`; older addresses 301. Other records keep `slugParam`/`idFromParam`. Why: short URLs, old links still work.
- Every route declares `staticData.sitemap`; `/sitemap.xml` reads public content with the publishable key. Why: private pages stay out.

- Blog categories live in `blog_categories` (public reads, admin writes), referenced by `blog_posts.category`; category and post slugs never change after creation. Why: stable public addresses for search engines.

- Saved-search alerts are rows written by a database trigger when a non-export listing becomes active; the admin's validation then calls `sendSearchAlertEmails` (server function, or Cloud `/api/public/admin-search-alert-emails` from sayara.tn), which checks `has_role`. Why: matches stay server-enforced.

- Contact messages, listing reports and favourites use browser Cloud queries under RLS: visitors may only insert contact messages, members report another seller's active listing once, favourites are owner-only; admin reads and clears reports and messages; Cloud e-mails each saved contact message, reread by ID. Why: same single path as listings, with every rule enforced in the database.

- Seller statistics use a private per-listing counter table with owner-only reads and a narrowly scoped increment RPC for active listings; no visitor identity is stored. Why: public listing columns must not disclose seller analytics or accept arbitrary total edits.

- Listing promotions (`featured_until`, `urgent_until`) are written only by the admin through the `admin_set_listing_promotion` RPC; `set_listing_seller` discards seller-supplied values, and professionals only insert or delete rows in `listing_promotion_requests`. Why: a seller must not promote a listing without the owner's decision.
- Import, valuation and used-car comparison tools compute in the browser from pure functions in `src/lib` and public listing reads; the comparison selection lives in local storage and the address. Why: they store nothing and need no account.

- Account deletion uses the shared `deleteAccountAsAdmin` helper: Cloud UI calls `deleteAccount`; sayara.tn sends its bearer token to Cloud `/api/public/admin-delete-account` (exact origin allowlist, verified identity). Both check `has_role` as the caller before privileged deletion; administrators and self-deletion are refused. Why: Hostinger must never need or receive the Cloud service-role key.

- Service ads live in `service_listings`, separate from car `listings`, read and written from the browser client under RLS; the `set_service_listing_owner` trigger snapshots the provider name from the profile, forces member inserts and content edits to `pending` and leaves status decisions to the admin role; photos reuse the private `listing-photos` bucket. Why: a service is not a vehicle, yet nothing reaches the public without the owner's validation.
- Spare-part ads (`part_listings`, tree in `part_categories.parent`) follow the service-ad rules. Why: one validation path.
- Service categories live in `service_categories` (public reads, admin-only inserts/deletes), referenced by `service_listings.category`; a category still used cannot be deleted. Why: ads keep a valid category.
- Service accounts are two extra `profiles.account_type` values (`service_particulier`, `service_pro`), separate from car-seller types: only they (and the admin) insert `service_listings`, they cannot insert `listings`, and `service_listings.provider_type` is snapshotted from the profile by trigger and kept in sync on profile changes. `admin_list_accounts` takes `services` or `vehicules` to list one family. Why: service registration is independent of car sellers and the provider type must not be spoofed.
- A professional Services auto account keeps its logo (`profiles.logo_path`, own folder of `professional-logos`) and `opening_hours` on its profile; triggers snapshot both onto `service_listings` (`provider_logo_path`, `provider_hours`) and the logo is publicly signable only while one of its ads is active. Why: profiles are owner-only, yet service pages must show the provider's logo and hours without trusting the client.

- The phone app lives in `expo/` and reads data only through operations declared with `apiHandlers` under `src/routes/api/public/` (generated client `expo/lib/api.gen.ts`); public reads rerun the site's RLS as the caller. Why: installed builds depend on these schemas, so they change additively.
- Ads in the phone app load through `expo/lib/ads.ts` (guarded native module, `ads.web.ts` stub) and unit IDs live there with the app IDs in `expo/app.json`. Why: a plain import crashes builds and the preview without the ads module.
- The phone app signs in with the site's Supabase Auth accounts (`expo/lib/supabase-auth.ts`, server verifier `src/lib/supabase-auth-api.server.ts`); messaging operations require sign-in and run under the caller's RLS, and a conversation is opened only through the `start_listing_conversation` RPC. Why: the app and the site share one account and the same messaging rules.
- The phone app publishes ads through `getPublishForm` (the server describes the form, the profile step or the refusal), `uploadListingPhoto` and `publishAd`, which reuse the site's form schemas as the caller; refusals to correct answer 422. Why: one set of rules, and forms change without a new app build.
- Phone app pages live in the shared tab group under `expo/app/(tabs)/`; bottom content uses `useTabSpace`. Why: the bottom menu stays on every page.
