
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = "https://iyaedcmfhiyjgshfdriu.supabase.co";

const supabaseKey = "sb_publishable_f5RT6xsH5JkMqr_tWb8rcw_V2_IhcaQ";

export const supabase = createClient(
    supabaseUrl,
    supabaseKey
);
