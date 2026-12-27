/* Connects this website to your Supabase project. SETUP.md shows where to find both values.
   Both are safe to publish: the database rules decide what each visitor may do.
   Never put a "secret" or "service_role" key here. */
window.KC_CONFIG = {
  supabaseUrl: "https://nteglzomintojoemekge.supabase.co",   // looks like https://abcdefgh.supabase.co
  supabaseKey: "sb_publishable_ovNLHDha6zODck5yFlJ7TA_lEqY9-62",   // starts with sb_publishable_
  emailReady: false  // change to true only after you set up custom SMTP email in Supabase
};
