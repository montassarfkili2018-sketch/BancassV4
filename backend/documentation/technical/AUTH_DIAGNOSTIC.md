# AUTH_DIAGNOSTIC.md

## Pourquoi les 5 tests AuthV1ControllerTest échouent (401/403 vs 200)

### Constat
- **5 échecs** sur 6 tests dans `AuthV1ControllerTest` : AssertionError `expected:<200> but was:<401>` ou `expected:<200> but was:<403>`
- **30 tests AV** passent (mvn test -Dtest="*AssistanceVoyage*" → 30 tests, 0 failures)

---

### Cause racine : Configuration de sécurité + Mock incomplet

#### 1. `SecurityConfiguration.java` — Permissions par défaut
```java
// Seuls ces endpoints sont PERMIT_ALL (sans JWT)
.requestMatchers("/api/auth/login", "/api/auth/bootstrap-status", "/actuator/health").permitAll()
// TOUT LE RESTE (dont /api/auth/me, /api/auth/refresh) → AUTHENTIFIÉ
.anyRequest().authenticated()
```

#### 2. `AuthV1ControllerTest.java` — Ce qui manque
- Le test **NE mocke PAS** `JwtAuthenticationFilter`
- Il envoie `Authorization: Bearer valid.jwt.token` (token **fictif**)
- Le filtre JWT **réel** s'exécute (chargé par `@WebMvcTest` + `SecurityConfiguration`)
- `JwtService` est **mocké dans le test** (`@MockBean JwtService jwtService`)
- **MAIS** : le filtre JWT est instancié **AVANT** l'injection du mock → il utilise le vrai `JwtService` (non mocké)
- Le vrai `JwtService` ne peut pas parser `"valid.jwt.token"` → lève exception → `SecurityContext` vidé → **401/403**

#### 3. `AssistanceVoyageV1ControllerIntegrationTest.java` — Comment AV contourne
```java
// Helper authAs() — INJECTE DIRECTEMENT dans SecurityContextHolder
private void authAs(String username, String... authorities) {
    var auth = new UsernamePasswordAuthenticationToken(
        username, null, authorities.stream().map(SimpleGrantedAuthority::new).toList()
    );
    SecurityContextHolder.getContext().setAuthentication(auth); // BYPASSE le filtre JWT
}
```
- `@WebMvcTest` + `@Import(SecurityConfiguration.class)` + **mock de `JwtService`**
- Le mock `JwtService` **est injecté dans le filtre** (car `@Import` charge la config complète)
- MAIS les tests AV **n'utilisent PAS le header Authorization** → ils appellent `authAs()` qui pose l'auth **après** le filtre
- Résultat : le filtre JWT passe (pas de header → pas d'erreur) → `authAs()` pose le principal → **200 OK**

---

### Preuve : Différence d'approche

| Aspect | AuthV1ControllerTest | AssistanceVoyageV1ControllerIntegrationTest |
|--------|---------------------|---------------------------------------------|
| Header `Authorization` | ✅ Oui (`Bearer valid.jwt.token`) | ❌ Non |
| `authAs()` / `SecurityContextHolder` | ❌ Non | ✅ Oui (dans `@BeforeEach`) |
| Mock `JwtService` injecté dans filtre | ❌ Non (ordre d'init) | ✅ Oui (via `@Import`) |
| Filtre JWT exécute parsing | ✅ Oui → **échec** | ❌ Non (pas de header) |

---

### Pourquoi 41 erreurs (ApplicationContext) sur les autres contrôleurs ?

Même cause : `@WebMvcTest` + `SecurityConfiguration` → `JwtAuthenticationFilter` instancié → **pas de `JwtService` bean** (car `@WebMvcTest` ne charge pas les services).

```
Caused by: NoSuchBeanDefinitionException: No qualifying bean of type 'com.bancassurance.v3.security.JwtService'
```

Seuls les tests qui **mockent `JwtService` via `@MockBean`** ET **l'importent via `@Import(SecurityConfiguration.class)`** évitent ce crash — mais **AuthV1ControllerTest ne le fait pas**.

---

### Conclusion
- **AV tests passent** : ils contournent le filtre JWT par `SecurityContextHolder` (pas de header Authorization)
- **Auth tests échouent** : ils envoient un header JWT fictif → le vrai filtre essaie de parser → échoue → 401/403
- **Autres contrôleurs crashent** : `@WebMvcTest` + SecurityConfiguration sans mock JwtService → contexte ne charge pas

**Ce n'est PAS un bug AV** — c'est une incohérence de test pre-existante sur la config sécurité.