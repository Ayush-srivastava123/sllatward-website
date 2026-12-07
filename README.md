# Slatt Ward website

Catalogue website with product photography, an English/Arabic language option and WhatsApp enquiries.

## Product admin

After the one-time setup below, open `https://sllatward.com/admin/` and sign in with the invited admin email and the password you set from the invitation. Use **Products** to add products, upload a photo, change a description, hide an item, or delete it. **Publish** saves the change to GitHub and triggers a Netlify deploy. The live site updates after the deploy succeeds.

Use **Visible on website** to hide an item while keeping its details in the admin. Set a **Signature piece order** to feature it on the homepage. The lowest three order numbers are displayed.

## One-time hosting setup

1. Connect the existing Slatt Ward Netlify project to `Ayush-srivastava123/sllatward-website` with `main` as the production branch. Use the repository root as the base directory. `netlify.toml` sets the build command and publish folder.
2. Enable **Netlify Identity** and set registration to **Invite only**.
3. Enable **Git Gateway** for the connected repository and set **Roles** to `catalogue-admin` so only designated catalogue admins can write to the repository.
4. Deploy the connected branch, then invite the chosen email through the Netlify Identity dashboard. Assign `catalogue-admin` to that Identity user. The invitation opens the site and forwards the user to the admin to set their password.
5. Verify that the invited admin can publish and that an account without the catalogue role cannot modify products.

This setup uses Netlify’s deprecated Git Gateway integration. It requires a project where the Git Gateway option is available. See the [Git Gateway setup](https://docs.netlify.com/manage/security/secure-access-to-sites/git-gateway/) and [Netlify Identity registration](https://docs.netlify.com/manage/security/secure-access-to-sites/identity/registration-login/) documentation.

## Build and preview

Run `node scripts/build-catalogue.mjs` from the repository. Serve the generated `_site` directory at the root of a local HTTP server to preview it. The source pages are kept in the repository, and product entries in `content/products` determine which items appear in the deployed catalogue, search, and homepage. The generated `_site` folder is ignored by Git.

The localhost editor uses the Decap filesystem proxy for development. Email and password sign-in applies to the deployed admin.
