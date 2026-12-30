# Phone app rules
- The phone app publishes ads through `getPublishForm` (the server describes the form, the profile step or the refusal), `uploadListingPhoto` and `publishAd`, which reuse the site's form schemas as the caller; refusals to correct answer 422. Why: one set of rules, and forms change without a new app build.
- Ads in the phone app load through `expo/lib/ads.ts` (guarded native module, `ads.web.ts` stub) and unit IDs live there with the app IDs in `expo/app.json`. Why: a plain import crashes builds and the preview without the ads module.
