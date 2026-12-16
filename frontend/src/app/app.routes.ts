import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { anyPermissionGuard, permissionGuard } from './core/guards/permission.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  // ddd
  // L'Incendie a sa page unifiée : ancien lien redirigé (déclaré AVANT la
  // route paramétrée pour qu'elle capte `souscription/INCENDIE` en premier).
  { path: 'souscription/INCENDIE', redirectTo: '/incendie' },
  // Ancien lien Hayya : redirigé vers la page unifiée (déclaré AVANT la route
  // paramétrée, même motif que INCENDIE ci-dessus).
  { path: 'souscription/HAYYA', redirectTo: '/hayya' },
  { path: 'souscription/TD', redirectTo: '/td' },
  // Parcours TLS : redirection de l'URL legacy vers le module dédié.
  // Déclaré AVANT la route paramétrée `souscription/:produit` pour qu'elle
  // capte `souscription/TLS_ASSIST_V` en premier (même motif que INCENDIE/TD).
  { path: 'souscription/TLS_ASSIST_V', redirectTo: '/tls/client' },
  {
    path: 'souscription/:produit',
    canActivate: [authGuard, permissionGuard('SOUSCRIPTION_CREATE')],
    loadComponent: () =>
      import('./features/souscription/souscription.component').then((m) => m.SouscriptionComponent),
  },
  {
    // Parcours Assistance Voyage en 3 pages séparées (Client → Devis → Tarif),
    // navigation séquentielle reproduisant le parcours Legacy XHTML.
    // La garde s'applique à la page entière et aux 3 pages enfants.
    path: 'assistance-voyage',
    canActivate: [authGuard, permissionGuard('SOUSCRIPTION_CREATE')],
    children: [
      { path: '', redirectTo: 'client', pathMatch: 'full' },
      {
        path: 'client',
        loadComponent: () =>
          import('./assistance-voyage/av-client.component').then((m) => m.AvClientComponent),
      },
      {
        path: 'devis',
        loadComponent: () =>
          import('./assistance-voyage/av-devis.component').then((m) => m.AvDevisComponent),
      },
      {
        path: 'tarif',
        loadComponent: () =>
          import('./assistance-voyage/av-tarif.component').then((m) => m.AvTarifComponent),
      },
    ],
  },
  // Ancienne URL : /assistance-voyage/contrat redirigé vers /assistance-voyage/tarif.
  { path: 'assistance-voyage/contrat', redirectTo: '/assistance-voyage/tarif' },
  {
    // Parcours Incendie en 5 pages séparées, reconstituant le parcours Legacy
    // XHTML (clientInc → DevisIncendie → TarifInc → incendieAliment → Contrat).
    // La garde s'applique à la page entière et aux 5 pages enfants. Les données
    // de parcours sont conservées (IncendieParcoursService + miroir
    // sessionStorage) pour survivre à la navigation et au F5.
    path: 'incendie',
    canActivate: [authGuard, permissionGuard('SOUSCRIPTION_CREATE')],
    children: [
      { path: '', redirectTo: 'client', pathMatch: 'full' },
      {
        path: 'client',
        loadComponent: () =>
          import('./incendie/incendie-client.component').then((m) => m.IncendieClientComponent),
      },
      {
        path: 'devis',
        loadComponent: () =>
          import('./incendie/incendie-devis.component').then((m) => m.IncendieDevisComponent),
      },
      {
        path: 'tarif',
        loadComponent: () =>
          import('./incendie/incendie-tarif-inc.component').then((m) => m.IncendieTarifIncComponent),
      },
      {
        path: 'aliment',
        loadComponent: () =>
          import('./incendie/incendie-aliment.component').then((m) => m.IncendieAlimentComponent),
      },
      {
        path: 'contrat',
        loadComponent: () =>
          import('./incendie/incendie-contrat.component').then((m) => m.IncendieContratComponent),
      },
    ],
  },
  // Parcours TLS (Assistance Voyage TLS) : variante distincte de l'Assistance
  // Voyage standard. Étape 1 (client) implémentée ; étapes suivantes non
  // existantes (blocage API documenté). Garde : SOUSCRIPTION_CREATE existante.
  // Équivalence avec la garde legacy `gestionProfil.souscriptionAssistanceTls`
  // NON démontrée — documenter le besoin de clarification.
  {
    path: 'tls',
    canActivate: [authGuard, permissionGuard('SOUSCRIPTION_CREATE')],
    children: [
      { path: '', redirectTo: 'client', pathMatch: 'full' },
      {
        path: 'client',
        loadComponent: () =>
          import('./tls/tls-client.component').then((m) => m.TlsClientComponent),
      },
    ],
  },
  // Page unifiée Hayya (INVESTI / FUTURE DREAMS) : onglets Souscription /
  // Devis / Contrats (même schéma que l'Assistance de voyage et l'Incendie).
  {
    path: 'hayya',
    canActivate: [authGuard, permissionGuard('SOUSCRIPTION_CREATE')],
    loadComponent: () => import('./features/hayya/hayya.component').then((m) => m.HayyaComponent),
  },
  // Anciennes URLs : redirections vers la page unifiée (onglets Devis / Contrat).
  { path: 'hayya/devis', redirectTo: '/hayya' },
  { path: 'hayya/contrat', redirectTo: '/hayya' },
  {
    // Page unifiée Grêle : Souscription / Devis / Contrats (routes enfants).
    path: 'grele',
    canActivate: [authGuard, permissionGuard('SOUSCRIPTION_CREATE')],
    loadComponent: () => import('./features/grele/grele.component').then((m) => m.GreleComponent),
    children: [
      { path: '', redirectTo: 'souscription', pathMatch: 'full' },
      { path: 'souscription', loadComponent: () => import('./features/grele/grele-souscription.component').then(m => m.GreleSouscriptionComponent) },
      { path: 'devis', loadComponent: () => import('./features/grele/grele-devis.component').then(m => m.GreleDevisComponent) },
      { path: 'contrat', loadComponent: () => import('./features/grele/grele-contrat.component').then(m => m.GreleContratComponent) },
    ]
  },
  { path: 'souscription/GRELE', redirectTo: '/grele' },
  {
    // Page unifiée Temporaire Décès (TD) : Souscription / Devis / Contrats.
    path: 'td',
    canActivate: [authGuard, permissionGuard('SOUSCRIPTION_CREATE')],
    loadComponent: () => import('./features/td/td.component').then((m) => m.TdComponent),
    children: [
      { path: '', redirectTo: 'souscription', pathMatch: 'full' },
      { path: 'souscription', loadComponent: () => import('./features/td/td-souscription.component').then(m => m.TdSouscriptionComponent) },
      { path: 'devis', loadComponent: () => import('./features/td/td-devis.component').then(m => m.TdDevisComponent) },
      { path: 'contrat', loadComponent: () => import('./features/td/td-contrat.component').then(m => m.TdContratComponent) },
    ]
  },
  {
    path: 'consultation/contrats',
    canActivate: [authGuard, permissionGuard('CONSULTATION_CONTRATS')],
    loadComponent: () =>
      import('./features/consultation/recherche-contrats.component').then((m) => m.RechercheContratsComponent),
  },
  {
    path: 'contrats/gestion',
    canActivate: [authGuard, permissionGuard('CONSULTATION_CONTRATS')],
    loadComponent: () =>
      import('./features/contrats/gestion-contrats.component').then((m) => m.GestionContratsComponent),
  },
  {
    path: 'consultation/clients',
    canActivate: [authGuard, permissionGuard('CONSULTATION_CONTRATS')],
    data: { section: 'clients' },
    loadComponent: () =>
      import('./features/consultation/consultation.component').then((m) => m.ConsultationComponent),
  },
  {
    path: 'consultation/reglements',
    canActivate: [authGuard, permissionGuard('CONSULTATION_REGLEMENTS')],
    data: { section: 'reglements' },
    loadComponent: () =>
      import('./features/consultation/consultation.component').then((m) => m.ConsultationComponent),
  },
  {
    path: 'consultation/historique',
    canActivate: [authGuard, permissionGuard('CONSULTATION_HISTORIQUE')],
    data: { section: 'historique' },
    loadComponent: () =>
      import('./features/consultation/consultation.component').then((m) => m.ConsultationComponent),
  },
  {
    path: 'documents',
    canActivate: [authGuard, anyPermissionGuard('DOCUMENTS_UPLOAD', 'DOCUMENTS_VALIDATE')],
    loadComponent: () =>
      import('./features/documents/documents.component').then((m) => m.DocumentsComponent),
  },
  {
    path: 'finance/encaissement',
    canActivate: [authGuard, permissionGuard('FINANCE_ENCAISSEMENT')],
    data: { operation: 'encaissement' },
    loadComponent: () =>
      import('./features/finance/finance.component').then((m) => m.FinanceComponent),
  },
  {
    path: 'finance/versement',
    canActivate: [authGuard, permissionGuard('FINANCE_VERSEMENT_LIBRE')],
    data: { operation: 'versement' },
    loadComponent: () =>
      import('./features/finance/finance.component').then((m) => m.FinanceComponent),
  },
  {
    path: 'finance/annulation',
    canActivate: [authGuard, permissionGuard('FINANCE_ANNULATION')],
    data: { operation: 'annulation' },
    loadComponent: () =>
      import('./features/finance/finance.component').then((m) => m.FinanceComponent),
  },
  {
    // Écran 9 — Transferts : génération fichiers fixe-width (TDST/VST/VTST)
    // Permission : profil-based (TDST/VST/VTST) — pas de PermissionCode dédié côté backend.
    // Garde utilisée : FINANCE_ANNULATION (existante, documentée comme gap).
    path: 'finance/transfert',
    canActivate: [authGuard, permissionGuard('FINANCE_ANNULATION')],
    loadComponent: () =>
      import('./features/finance/transferts.component').then((m) => m.TransfertsComponent),
  },
  {
    path: 'administration/utilisateurs',
    canActivate: [authGuard, permissionGuard('ADMIN_UTILISATEURS')],
    data: { section: 'utilisateurs' },
    loadComponent: () =>
      import('./features/administration/administration.component').then((m) => m.AdministrationComponent),
  },
  {
    path: 'administration/societes',
    canActivate: [authGuard, permissionGuard('ADMIN_AGENCES')],
    data: { section: 'societes' },
    loadComponent: () =>
      import('./features/administration/administration.component').then((m) => m.AdministrationComponent),
  },
  {
    path: 'administration/conventions',
    canActivate: [authGuard, permissionGuard('ADMIN_AGENCES')],
    data: { section: 'conventions' },
    loadComponent: () =>
      import('./features/administration/administration.component').then((m) => m.AdministrationComponent),
  },
  {
    path: 'administration/profils',
    canActivate: [authGuard, permissionGuard('ADMIN_PROFILS')],
    data: { section: 'profils' },
    loadComponent: () =>
      import('./features/administration/administration.component').then((m) => m.AdministrationComponent),
  },
  {
    path: 'administration/agences',
    canActivate: [authGuard, permissionGuard('ADMIN_AGENCES')],
    data: { section: 'agences' },
    loadComponent: () =>
      import('./features/administration/administration.component').then((m) => m.AdministrationComponent),
  },
  {
    path: 'administration/parametres',
    canActivate: [authGuard, permissionGuard('ADMIN_PARAMETRAGE')],
    data: { section: 'parametres' },
    loadComponent: () =>
      import('./features/administration/administration.component').then((m) => m.AdministrationComponent),
  },
  {
    // Écran 10 — Configuration : gestion avancée des paramètres (Ordre, Type, Ajout)
    // Plus riche que l'onglet "Paramètres" de l'Administration (inline edit seulement).
    path: 'administration/configuration',
    canActivate: [authGuard, permissionGuard('ADMIN_PARAMETRAGE')],
    loadComponent: () =>
      import('./features/administration/configuration.component').then((m) => m.ConfigurationComponent),
  },
  {
    // Écran 10 — Attente Agence : page de vérification d'agence avec polling 20s
    // Accessible sans permission spécifique (utilisateur déjà authentifié).
    path: 'attente-agence',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/administration/attente-agence.component').then((m) => m.AttenteAgenceComponent),
  },
  {
    path: 'administration/connecteurs',
    canActivate: [authGuard, permissionGuard('ADMIN_PARAMETRAGE')],
    loadComponent: () =>
      import('./features/administration/external-connectors.component').then((m) => m.ExternalConnectorsComponent),
  },
  {
    path: 'administration/connecteurs/console',
    canActivate: [authGuard, permissionGuard('ADMIN_PARAMETRAGE')],
    loadComponent: () =>
      import('./features/administration/external-api-console.component').then((m) => m.ExternalApiConsoleComponent),
  },
  {
    path: 'tarifs/societes',
    canActivate: [authGuard, permissionGuard('ADMIN_PARAMETRAGE')],
    loadComponent: () =>
      import('./features/tarifs/societes-tarifs.component').then((m) => m.SocietesTarifsComponent),
  },
  {
    // Écran 5 — Tarification Incendie : écran de résultat legacy
    // (TarifInc.xhtml) branché sur la création de devis existante.
    path: 'tarifs/incendie',
    canActivate: [authGuard, permissionGuard('SOUSCRIPTION_CREATE')],
    loadComponent: () =>
      import('./features/tarifs/incendie-tarif.component').then((m) => m.IncendieTarifComponent),
  },
  {
    path: 'mrh/client',
    canActivate: [authGuard, permissionGuard('SOUSCRIPTION_CREATE')],
    loadComponent: () =>
      import('./features/mrh/client-mrh/client-mrh.component').then((m) => m.ClientMrhComponent),
  },
  {
    path: 'mrh/souscription',
    canActivate: [authGuard, permissionGuard('SOUSCRIPTION_CREATE')],
    loadComponent: () =>
      import('./features/mrh/mrh-wizard/mrh-wizard.component').then((m) => m.MrhWizardComponent),
  },
  {
    path: 'prelevements',
    canActivate: [authGuard, permissionGuard('FINANCE_ENCAISSEMENT')],
    loadComponent: () =>
      import('./features/prelevements/prelevements.component').then((m) => m.PrelevementsComponent),
  },
  {
    path: 'bordereaux',
    canActivate: [authGuard, permissionGuard('BORDEREAUX')],
    loadComponent: () =>
      import('./features/bordereaux/bordereaux.component').then((m) => m.BordereauxComponent),
  },
  {
    path: 'profil',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/user/profil.component').then((m) => m.ProfilComponent),
  },
  {
    path: 'mot-de-passe',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/user/mot-de-passe.component').then((m) => m.MotDePasseComponent),
  },
  {
    path: 'mot-de-passe-oublie',
    loadComponent: () =>
      import('./features/user/mot-de-passe-oublie.component').then((m) => m.MotDePasseOublieComponent),
  },
  {
    path: 'changer-email',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/update-email.component').then((m) => m.UpdateEmailComponent),
  },
  // Accès refusé : réservé aux utilisateurs authentifiés (pour rester dans
  // l'espace avec la barre latérale), sans exigence de permission.
  {
    path: 'acces-refuse',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/errors/acces-refuse.component').then((m) => m.AccesRefuseComponent),
  },
  // Route inconnue : page 404 publique (plus de redirection vers /login).
  {
    path: '404',
    loadComponent: () =>
      import('./features/errors/page-introuvable.component').then((m) => m.PageIntrouvableComponent),
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/errors/page-introuvable.component').then((m) => m.PageIntrouvableComponent),
  },
];
