export type ConnectorEnvironment = 'DEV' | 'PREP' | 'PROD';
export type ConnectorKind = 'REST' | 'SOAP';
export type ConnectorAuthType =
  | 'NONE'
  | 'BEARER'
  | 'API_KEY'
  | 'BASIC'
  | 'OAUTH2_CLIENT_CREDENTIALS';
export type ConnectorHttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type ConnectorAccessMode = 'READ' | 'WRITE';
export type ConnectorStatus = 'UNKNOWN' | 'AVAILABLE' | 'UNAVAILABLE';

export interface ExternalConnectorEndpoint {
  id: number;
  name: string;
  path: string;
  method: ConnectorHttpMethod;
  parameters: Record<string, string>;
  headerNames: string[];
  requestContentType: string;
  responseFormat: string;
  accessMode: ConnectorAccessMode;
}

export interface ExternalConnector {
  id: number;
  systemName: string;
  description: string;
  kind: ConnectorKind;
  baseUrl: string;
  environment: ConnectorEnvironment;
  authType: ConnectorAuthType;
  authConfigured: boolean;
  headerNames: string[];
  timeoutMs: number;
  enabled: boolean;
  writeEnabled: boolean;
  status: ConnectorStatus;
  lastError: string | null;
  lastTestedAt: string | null;
  lastResponseMs: number | null;
  endpoints: ExternalConnectorEndpoint[];
  createdAt: string;
  updatedAt: string;
}

export interface ExternalConnectorInput {
  systemName: string;
  description: string;
  kind: ConnectorKind;
  baseUrl: string;
  environment: ConnectorEnvironment;
  authType: ConnectorAuthType;
  credentials?: Record<string, string>;
  headers?: Record<string, string>;
  timeoutMs: number;
  enabled: boolean;
  writeEnabled: boolean;
}

export interface ExternalConnectorEndpointInput {
  name: string;
  path: string;
  method: ConnectorHttpMethod;
  parameters: Record<string, string>;
  headers?: Record<string, string>;
  requestContentType: string;
  responseFormat: string;
  accessMode: ConnectorAccessMode;
}

export interface ConnectorCallResult {
  success: boolean;
  statusCode: number | null;
  durationMs: number;
  contentType: string | null;
  response: string;
  truncated: boolean;
  error: string | null;
  errorCode: string | null;
}

export interface ConnectorCallHistory {
  id: number;
  endpointName: string;
  method: ConnectorHttpMethod;
  statusCode: number | null;
  durationMs: number;
  outcome: 'SUCCESS' | 'ERROR';
  errorCode: string | null;
  createdAt: string;
}
