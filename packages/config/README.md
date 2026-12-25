# @western/config

The TypeScript config that the other packages share. Extend it in a `tsconfig.json`:

```json
{
  "extends": "@western/config/tsconfig.base.json"
}
```

It is strict, and also checks indexed access and unused code. The web app, extension and docs site have their own configs, from their frameworks.
