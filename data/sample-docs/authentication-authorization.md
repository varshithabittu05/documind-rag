# Authentication and Authorization

Authentication verifies who a user is; authorization decides what they may do. A common enterprise pattern is OpenID Connect for login, issuing ID tokens and access tokens. Privileges can be encoded as bitmasks inside tokens so services can check permissions without a database call on every request.

Server-side enforcement is essential: hiding a button in the UI is not security. Each service must verify the token signature, expiry and required privilege before performing an action. Pricing-tier restrictions are a form of authorization, where a capability is available only to organisations on certain plans.

Least privilege means granting the minimum permissions needed. Audit logs record who performed sensitive actions so security teams can investigate incidents.
