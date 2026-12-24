# Changelog

## [v3.9.0](https://github.com/auth0/auth0-ui-components/tree/v3.9.0) (2026-12-24)

[Full Changelog](https://github.com/auth0/auth0-ui-components/compare/v3.8.0...v3.9.0)

**Features**

- feat(core,react): upgrade zod to v4 [\#707](https://github.com/auth0/auth0-ui-components/pull/707) ([chakrihacker](https://github.com/chakrihacker))
- feat(react): add change provider action to guided setup [\#722](https://github.com/auth0/auth0-ui-components/pull/722) ([grandmaester](https://github.com/grandmaester))

**Bug Fixes**

- fix(core, react): use radio connection source in guided setup [\#711](https://github.com/auth0/auth0-ui-components/pull/711) ([grandmaester](https://github.com/grandmaester))
- fix(core,react): fix otp label issue [\#715](https://github.com/auth0/auth0-ui-components/pull/715) ([NaveenChand755](https://github.com/NaveenChand755))
- fix(core): document mfa flow hide keys so typedoc passes [\#721](https://github.com/auth0/auth0-ui-components/pull/721) ([chakrihacker](https://github.com/chakrihacker))

**Deprecated**

- feat(core,react): deprecate bundled fr and ja translations [\#719](https://github.com/auth0/auth0-ui-components/pull/719) ([chakrihacker](https://github.com/chakrihacker))

## [v3.8.0](https://github.com/auth0/auth0-ui-components/tree/v3.8.0) (2026-12-15)

[Full Changelog](https://github.com/auth0/auth0-ui-components/compare/v3.7.0...v3.8.0)

**Features**

- feat(core,react): add mfa step-up component [\#699](https://github.com/auth0/auth0-ui-components/pull/699) ([NaveenChand755](https://github.com/NaveenChand755))
- feat(core): handle unmet auth error for spa [\#701](https://github.com/auth0/auth0-ui-components/pull/701) ([NaveenChand755](https://github.com/NaveenChand755))

**Bug Fixes**

- fix(react): create provisioning config at the end of guided setup [\#700](https://github.com/auth0/auth0-ui-components/pull/700) ([grandmaester](https://github.com/grandmaester))

## [v3.7.0](https://github.com/auth0/auth0-ui-components/tree/v3.7.0) (2026-12-09)

[Full Changelog](https://github.com/auth0/auth0-ui-components/compare/v3.6.0...v3.7.0)

**Features**

- feat(core, react): add organization table component [\#573](https://github.com/auth0/auth0-ui-components/pull/573) ([harishsundar-okta](https://github.com/harishsundar-okta))
- feat(core, react): add organization delete component [\#577](https://github.com/auth0/auth0-ui-components/pull/577) ([harishsundar-okta](https://github.com/harishsundar-okta))
- feat(core, react): add organization create component [\#578](https://github.com/auth0/auth0-ui-components/pull/578) ([harishsundar-okta](https://github.com/harishsundar-okta))
- feat(core, react): add organization switcher component [\#579](https://github.com/auth0/auth0-ui-components/pull/579) ([harishsundar-okta](https://github.com/harishsundar-okta))
- feat(core, react): add scim token create form with scope selection [\#583](https://github.com/auth0/auth0-ui-components/pull/583) ([chakrihacker](https://github.com/chakrihacker))
- feat(core, react): add sdk wiring for sso guided setup [\#585](https://github.com/auth0/auth0-ui-components/pull/585) ([grandmaester](https://github.com/grandmaester))
- feat(core, react): add stepper, markdown and copy primitives for guided setup [\#587](https://github.com/auth0/auth0-ui-components/pull/587) ([grandmaester](https://github.com/grandmaester))
- feat(core, react): return created provider and share strategy config keys [\#592](https://github.com/auth0/auth0-ui-components/pull/592) ([grandmaester](https://github.com/grandmaester))
- feat(core, react): add sso guided setup instructions engine [\#593](https://github.com/auth0/auth0-ui-components/pull/593) ([grandmaester](https://github.com/grandmaester))
- feat(core, react): add sso guided setup card and instruction components [\#595](https://github.com/auth0/auth0-ui-components/pull/595) ([grandmaester](https://github.com/grandmaester))
- feat(core): gwds core changes [\#596](https://github.com/auth0/auth0-ui-components/pull/596) ([NaveenChand755](https://github.com/NaveenChand755))
- feat(react): gwds react changes [\#598](https://github.com/auth0/auth0-ui-components/pull/598) ([NaveenChand755](https://github.com/NaveenChand755))
- feat(react): test cases for gwds [\#599](https://github.com/auth0/auth0-ui-components/pull/599) ([NaveenChand755](https://github.com/NaveenChand755))
- feat(core, react): add domain discovery and alias foundation [\#606](https://github.com/auth0/auth0-ui-components/pull/606) ([rax7389](https://github.com/rax7389))
- feat(react): gate domain association and IdP enablement on domain_aliases_config [\#607](https://github.com/auth0/auth0-ui-components/pull/607) ([rax7389](https://github.com/rax7389))
- feat(react): add domain discovery switch, create option and post-verify prompt [\#609](https://github.com/auth0/auth0-ui-components/pull/609) ([rax7389](https://github.com/rax7389))
- feat(core, react): gate SSO provider changes on the organization's access level [\#611](https://github.com/auth0/auth0-ui-components/pull/611) ([rax7389](https://github.com/rax7389))
- feat(core): add sso provider test types, permissions and scopes [\#613](https://github.com/auth0/auth0-ui-components/pull/613) ([chakrihacker](https://github.com/chakrihacker))
- feat(react): add guided setup to sso provider create [\#621](https://github.com/auth0/auth0-ui-components/pull/621) ([grandmaester](https://github.com/grandmaester))
- feat(core,react): use configured attribute mappings in guided setup [\#622](https://github.com/auth0/auth0-ui-components/pull/622) ([grandmaester](https://github.com/grandmaester))
- feat(core,react): add guided provisioning setup to sso provider edit [\#623](https://github.com/auth0/auth0-ui-components/pull/623) ([grandmaester](https://github.com/grandmaester))
- feat(react): gate domain assign and remove by verification mode and access level [\#626](https://github.com/auth0/auth0-ui-components/pull/626) ([rax7389](https://github.com/rax7389))
- feat(core,react): integrate test connection and lifecycle into guided setup [\#627](https://github.com/auth0/auth0-ui-components/pull/627) ([grandmaester](https://github.com/grandmaester))
- feat(react): add sso provider test card, overlay and result ui [\#628](https://github.com/auth0/auth0-ui-components/pull/628) ([chakrihacker](https://github.com/chakrihacker))
- feat: add changelog and release notes generation [\#640](https://github.com/auth0/auth0-ui-components/pull/640) ([rax7389](https://github.com/rax7389))
- feat(react): delete organizations from the organization table [\#643](https://github.com/auth0/auth0-ui-components/pull/643) ([harishsundar-okta](https://github.com/harishsundar-okta))
- feat(react, core): added fixed height div/spinner for Images and UAP scenarios covered [\#648](https://github.com/auth0/auth0-ui-components/pull/648) ([grandmaester](https://github.com/grandmaester))

**Bug Fixes**

- fix(core): take turns when components request tokens together [\#586](https://github.com/auth0/auth0-ui-components/pull/586) ([harishsundar-okta](https://github.com/harishsundar-okta))
- fix(core,react): remove webauthn enrollment and use vendored sdk builds [\#629](https://github.com/auth0/auth0-ui-components/pull/629) ([harishsundar-okta](https://github.com/harishsundar-okta))
- fix(react): add scroll behavior to the guided setup pages [\#649](https://github.com/auth0/auth0-ui-components/pull/649) ([grandmaester](https://github.com/grandmaester))
- fix(react, core): offer domains when creating a provider based on domain_aliases_config [\#658](https://github.com/auth0/auth0-ui-components/pull/658) ([rax7389](https://github.com/rax7389))
- fix(core, react): apply custom messages on the SSO tab and stop filtering provider lists by member access level [\#667](https://github.com/auth0/auth0-ui-components/pull/667) ([rax7389](https://github.com/rax7389))
- fix(react): make verify dialog labels and domain custom messages work [\#671](https://github.com/auth0/auth0-ui-components/pull/671) ([rax7389](https://github.com/rax7389))
- fix(core, react): request guided setup instructions in es, fr and ja [\#672](https://github.com/auth0/auth0-ui-components/pull/672) ([grandmaester](https://github.com/grandmaester))
- fix(core): handle a missing My Org permissions claim without locking actions [\#679](https://github.com/auth0/auth0-ui-components/pull/679) ([rax7389](https://github.com/rax7389))
- fix(core, react): format files to the repo's prettier version [\#692](https://github.com/auth0/auth0-ui-components/pull/692) ([grandmaester](https://github.com/grandmaester))

**Refactoring**

- refactor(core, react): split samlp configure form into shared sections [\#589](https://github.com/auth0/auth0-ui-components/pull/589) ([grandmaester](https://github.com/grandmaester))
- refactor(react): share one idp poll timing across sso google provisioning [\#684](https://github.com/auth0/auth0-ui-components/pull/684) ([chakrihacker](https://github.com/chakrihacker))

**Other**

- chore(examples): seed discovery policy, domain aliases and SCIM limits in bootstrap [\#610](https://github.com/auth0/auth0-ui-components/pull/610) ([rax7389](https://github.com/rax7389))
- chore(core): removed sdk tarballs and added released version [\#686](https://github.com/auth0/auth0-ui-components/pull/686) ([grandmaester](https://github.com/grandmaester))
