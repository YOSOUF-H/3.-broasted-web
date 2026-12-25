
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createClient() {
  const jar = await cookies();

  type CookieToSet = {
    name: string;
    value: string;
    options?: Parameters<typeof jar.set>[2];
  };

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),

        setAll: (items: CookieToSet[]) => {
          try {
            items.forEach(({ name, value, options }) => {
              jar.set(name, value, options);
            });
          } catch {
            // قد لا يكون تعديل Cookies مسموحًا
            // داخل Server Components.
          }
        },
      },
    }
  );
}
