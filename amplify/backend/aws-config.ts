// Delegate config to minimal version to avoid duplicate initialization
import minimalConfig, { isConfigured as minimalConfigured, configureAWS, checkIfConfigured } from '../../src/aws-config-minimal';
export default minimalConfig;
export { minimalConfigured as isConfigured, configureAWS, checkIfConfigured };