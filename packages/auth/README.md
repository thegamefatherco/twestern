# @western/auth

The [Better Auth](https://www.better-auth.com) setup: sign-in with email and password.

```ts
import { createAuth } from "@western/auth";

const auth = createAuth(ENV);
```

`createAuth` takes its settings as an argument and reads no environment variables itself, so the app that calls it stays in charge of them. The package also exports the `Session` type.

**No database is set up.** Users and sessions are kept in memory and are lost on restart.
