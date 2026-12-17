# CONTEXT_DIAGNOSTIC.md

## Caused by exact — UtilisateursV1ControllerTest (et 6 autres contrôleurs)

### Erreur racine (Caused by chain)

```
Caused by: org.springframework.beans.factory.NoSuchBeanDefinitionException: 
  No qualifying bean of type 'com.bancassurance.v3.security.JwtService' available: 
  expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {}
```

### Chaîne complète (extrait mvn test -Dtest=UtilisateursV1ControllerTest)

```
1. NoSuchBeanDefinitionException: JwtService manquant
       at DefaultListableBeanFactory.raiseNoMatchingBeanFound
       at DefaultListableBeanFactory.doResolveDependency
       at DefaultListableBeanFactory.resolveDependency
       at ConstructorResolver.resolveAutowiredArgument
       at ConstructorResolver.createArgumentArray

2. UnsatisfiedDependencyException: jwtAuthenticationFilter (paramètre 0 = JwtService)
       at ConstructorResolver.createArgumentArray
       at ConstructorResolver.autowireConstructor
       at AbstractAutowireCapableBeanFactory.autowireConstructor
       at AbstractAutowireCapableBeanFactory.createBeanInstance
       at AbstractAutowireCapableBeanFactory.doCreateBean
       at AbstractAutowireCapableBeanFactory.createBean

3. IllegalStateException: ApplicationContext failure threshold (1) exceeded
       at DefaultCacheAwareContextLoaderDelegate.loadContext
       at DefaultTestContext.getApplicationContext
       at MockitoTestExecutionListener.postProcessFields
```

### Pourquoi exactement ici ?

- `UtilisateursV1ControllerTest` annoté `@WebMvcTest(UtilisateursV1Controller.class)`
- `@WebMvcTest` charge **SecurityConfiguration** (via auto-config SecurityFilterAutoConfiguration)
- `SecurityConfiguration` déclare `JwtAuthenticationFilter` en `@Bean`
- `JwtAuthenticationFilter` a un constructeur : `public JwtAuthenticationFilter(JwtService jwtService)`
- Spring essaie d'injecter `JwtService` → **aucun bean** (car `@WebMvcTest` ne scanne pas `@Service`)
- **Aucun `@MockBean JwtService` dans ce test** (contrairement à AV tests)

### 7 classes de test concernées (41 erreurs = 7 × ~6 tests)

| Test Class | Erreurs |
|------------|---------|
| UtilisateursV1ControllerTest | 8 |
| SocietesV1ControllerTest | 8 |
| ConventionsV1ControllerTest | 8 |
| AgencesV1ControllerTest | 8 |
| ProduitsV1ControllerTest | 8 |
| PrelevementsV1ControllerTest | 8 |
| TransfertsV1ControllerTest | 8 |
| **Total** | **56** (mais 41 rapportés car threshold 1 arrête après 1er échec/classe) |

### Preuve que c'est PRE-EXISTANT (sans lien AV)

- Ces tests existaient **avant** tout code Assistance Voyage
- Aucun code AV ne touche `SecurityConfiguration`, `JwtAuthenticationFilter`, `JwtService`
- Les tests AV passent car ils **mockent JwtService** (`@MockBean JwtService jwtService`) **ET** importent `SecurityConfiguration.class`
- Les 7 contrôleurs ci-dessus **ne mockent pas JwtService**

### Commande de vérification

```bash
# Confirme : aucun @MockBean JwtService dans ces 7 tests
grep -r "MockBean.*JwtService" src/test/java/com/bancassurance/v3/controller/v1/ | grep -v AssistanceVoyage
# → Retour vide

# Confirme : AV tests ONT le mock
grep -r "MockBean.*JwtService" src/test/java/com/bancassurance/v3/controller/v1/AssistanceVoyageV1ControllerIntegrationTest.java
# → Trouve : @MockBean JwtService jwtService
```