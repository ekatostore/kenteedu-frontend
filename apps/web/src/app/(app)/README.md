# (app) route group — not used

The school app was built as its own Next.js app, `apps/school`, served on each school's
address (`{school}.{NEXT_PUBLIC_TENANT_ROOT_DOMAIN}`). This site stays the public marketing
site; its sign-in page only finds a school and hands over to that address.
