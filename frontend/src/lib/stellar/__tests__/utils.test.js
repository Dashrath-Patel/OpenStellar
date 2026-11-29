import { getStellarServer, getNetworkPassphrase } from '../utils';
import * as StellarSdk from '@stellar/stellar-sdk';

describe('Stellar utils - network/server helpers', () => {
    const originalEnv = process.env.REACT_APP_STELLAR_NETWORK;

    afterEach(() => {
        // Restore original env variable after each test
        if (originalEnv !== undefined) {
            process.env.REACT_APP_STELLAR_NETWORK = originalEnv;
        } else {
            delete process.env.REACT_APP_STELLAR_NETWORK;
        }
    });

    test('getStellarServer defaults to public network when no env or param', () => {
        delete process.env.REACT_APP_STELLAR_NETWORK;
        const server = getStellarServer();
        expect(server.serverURL).toBe('https://horizon.stellar.org');
        // SDK should be set to public network
        expect(StellarSdk.Network.current()).toBe(StellarSdk.Networks.PUBLIC);
    });

    test('getStellarServer respects REACT_APP_STELLAR_NETWORK env variable', () => {
        process.env.REACT_APP_STELLAR_NETWORK = 'testnet';
        const server = getStellarServer();
        expect(server.serverURL).toBe('https://horizon-testnet.stellar.org');
        expect(StellarSdk.Network.current()).toBe(StellarSdk.Networks.TESTNET);
    });

    test('getStellarServer overrides env with explicit argument', () => {
        process.env.REACT_APP_STELLAR_NETWORK = 'testnet';
        const server = getStellarServer('public');
        expect(server.serverURL).toBe('https://horizon.stellar.org');
        expect(StellarSdk.Network.current()).toBe(StellarSdk.Networks.PUBLIC);
    });

    test('getNetworkPassphrase returns correct passphrase for known networks', () => {
        expect(getNetworkPassphrase('mainnet')).toBe(StellarSdk.Networks.PUBLIC);
        expect(getNetworkPassphrase('testnet')).toBe(StellarSdk.Networks.TESTNET);
        expect(getNetworkPassphrase('futurenet')).toBe(StellarSdk.Networks.FUTURENET);
        expect(getNetworkPassphrase('standalone')).toBe(StellarSdk.Networks.STANDALONE);
    });

    test('getNetworkPassphrase falls back to testnet for unknown network', () => {
        expect(getNetworkPassphrase('unknown')).toBe(StellarSdk.Networks.TESTNET);
    });
});