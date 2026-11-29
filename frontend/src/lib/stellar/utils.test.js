import StellarSdk from 'stellar-sdk';
import { getStellarServer, loadAccountWithRetry, submitTransactionWithRetry } from './utils';

// Mock the Server class
jest.mock('stellar-sdk', () => {
    const mockLoadAccount = jest.fn();
    const mockSubmitTransaction = jest.fn();
    const MockServer = jest.fn(() => ({
        loadAccount: mockLoadAccount,
        submitTransaction: mockSubmitTransaction,
    }));
    return {
        Server: MockServer,
        Network: {
            useTestNetwork: jest.fn(),
            usePublicNetwork: jest.fn(),
        },
        Transaction: jest.fn(),
    };
});

describe('Stellar utils', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    test('getStellarServer selects testnet when env is testnet', () => {
        process.env.REACT_APP_STELLAR_NETWORK = 'testnet';
        const server = getStellarServer();
        expect(StellarSdk.Network.useTestNetwork).toHaveBeenCalled();
        expect(server).toBeInstanceOf(StellarSdk.Server);
    });

    test('getStellarServer selects public network by default', () => {
        delete process.env.REACT_APP_STELLAR_NETWORK;
        const server = getStellarServer();
        expect(StellarSdk.Network.usePublicNetwork).toHaveBeenCalled();
        expect(server).toBeInstanceOf(StellarSdk.Server);
    });

    test('loadAccountWithRetry succeeds without retries', async () => {
        const mockAccount = { accountId: 'GABC' };
        const server = getStellarServer();
        server.loadAccount.mockResolvedValueOnce(mockAccount);
        const result = await loadAccountWithRetry(server, 'GABC');
        expect(result).toBe(mockAccount);
        expect(server.loadAccount).toHaveBeenCalledTimes(1);
    });

    test('loadAccountWithRetry retries on failure', async () => {
        const mockAccount = { accountId: 'GDEF' };
        const server = getStellarServer();
        server.loadAccount
            .mockRejectedValueOnce(new Error('Network error'))
            .mockResolvedValueOnce(mockAccount);
        const result = await loadAccountWithRetry(server, 'GDEF', 2, 0);
        expect(result).toBe(mockAccount);
        expect(server.loadAccount).toHaveBeenCalledTimes(2);
    });

    test('submitTransactionWithRetry retries on transient errors', async () => {
        const mockTx = new StellarSdk.Transaction();
        const server = getStellarServer();
        const transientError = { response: { status: 504 } };
        server.submitTransaction
            .mockRejectedValueOnce(transientError)
            .mockResolvedValueOnce({ hash: 'abc123' });
        const result = await submitTransactionWithRetry(server, mockTx, 2, 0);
        expect(result.hash).toBe('abc123');
        expect(server.submitTransaction).toHaveBeenCalledTimes(2);
    });

    test('submitTransactionWithRetry does not retry on non‑transient errors', async () => {
        const mockTx = new StellarSdk.Transaction();
        const server = getStellarServer();
        const fatalError = new Error('Bad request');
        server.submitTransaction.mockRejectedValueOnce(fatalError);
        await expect(submitTransactionWithRetry(server, mockTx, 2, 0)).rejects.toThrow('Bad request');
        expect(server.submitTransaction).toHaveBeenCalledTimes(1);
    });
});