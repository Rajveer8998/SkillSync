/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
/* Shared Supabase client for SkillSync */
const SUPABASE_URL = 'https://icilueuxkyrqeifedqdy.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_EwrH4apPg_j9XP0VccHojA_yyVBa2U0';

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
