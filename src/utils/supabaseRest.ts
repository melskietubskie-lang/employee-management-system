const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export interface SupabaseResult<T> {
    ok: boolean
    data: T | null
    status: number
    error: string | null
}

export function isSupabaseConfigured(): boolean {
    return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
}

export async function supabaseRest<T>(path: string, init?: RequestInit): Promise<SupabaseResult<T>> {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        return { ok: false, data: null, status: 0, error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.' }
    }

    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
            ...init,
            headers: {
                apikey: SUPABASE_ANON_KEY,
                Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
                'Content-Type': 'application/json',
                ...(init?.headers ?? {}),
            },
        })

        if (!res.ok) {
            let message = `Request failed (${res.status}).`
            try {
                const body = (await res.json()) as { message?: string; error?: string }
                if (body?.message) message = body.message
                else if (body?.error) message = body.error
            } catch {
                // Response had no JSON body; keep the status-based message.
            }
            return { ok: false, data: null, status: res.status, error: message }
        }

        if (res.status === 204) return { ok: true, data: null, status: res.status, error: null }

        const text = await res.text()
        if (!text) return { ok: true, data: null, status: res.status, error: null }
        return { ok: true, data: JSON.parse(text) as T, status: res.status, error: null }
    } catch (error) {
        return {
            ok: false,
            data: null,
            status: 0,
            error: error instanceof Error ? error.message : 'Network error. Check your connection and Supabase settings.',
        }
    }
}
