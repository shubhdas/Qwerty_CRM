# TODO: Fix Lead Permissions and Visibility

## Steps to Complete

- [x] Add field permission for Lead.OwnerId (editable and readable) to Qwerty_CRM_User_PS.permissionset-meta.xml
- [x] Add field permission for Lead.OwnerId (editable and readable) to Qwerty_CRM_Admin_PS.permissionset-meta.xml
- [ ] Deploy the updated permission sets to the org using SFDX
- [ ] Confirm Lead Org-Wide Defaults (OWD) is set to Private in the org (manual check via Setup)
- [ ] Test Lead creation/editing as Test user to verify visibility and Owner field editability
