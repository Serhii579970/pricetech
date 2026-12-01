
import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Адреса твого проєкту Supabase
const SUPABASE_URL = "https://csdpepkiypyrgyvxsaqx.supabase.co";

// Твій публічний ключ
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_9_MhqWXQXXjeWYt9ChxONg_DJiu7Jne";

// Створюємо підключення
export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);
