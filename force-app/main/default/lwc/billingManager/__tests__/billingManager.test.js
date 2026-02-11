import { createElement } from '@lwc/engine-dom';
import BillingManager from 'c/billingManager';
import mockGetBillings from './getBillings.js';
import getBillings from '@salesforce/apex/QwertyCRMController.getBillings';
import { registerApexTestWireAdapter } from '@salesforce/wire-service-jest-util';

// Mocking Apex method
jest.mock(
    '@salesforce/apex/QwertyCRMController.getBillings',
    () => {
        return {
            default: jest.fn()
        };
    },
    { virtual: true }
);

// Register the wire adapter for getBillings
const getBillingsAdapter = registerApexTestWireAdapter(getBillings);

describe('c-billing-manager', () => {
    afterEach(() => {
        // The jsdom instance is shared across test cases in a single file so reset the DOM
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
        // Prevent data saved on mocks from leaking between tests
        jest.clearAllMocks();
    });

    it('renders the datatable with billing records when data is returned', () => {
        // Arrange
        const element = createElement('c-billing-manager', {
            is: BillingManager
        });

        // Act
        document.body.appendChild(element);
        // Emit data from the wire adapter.
        getBillingsAdapter.emit(mockGetBillings);

        // Return a promise to wait for any asynchronous DOM updates.
        return Promise.resolve().then(() => {
            // Assert
            const datatable = element.shadowRoot.querySelector('lightning-datatable');
            expect(datatable).not.toBeNull();
            expect(datatable.data.length).toBe(mockGetBillings.length);
            expect(datatable.data[0].Name).toBe('Bill-0001');
            expect(datatable.data[0].ProjectName).toBe('Website Redesign'); // Check flattened data
        });
    });

    it('displays an error toast when getBillings wire fails', () => {
        // Arrange
        const element = createElement('c-billing-manager', {
            is: BillingManager
        });
        // Mock handler for toast event
        const handler = jest.fn();
        element.addEventListener('lightning__showtoastevent', handler);

        // Act
        document.body.appendChild(element);
        // Emit error from the wire adapter.
        getBillingsAdapter.error({ body: { message: 'An error occurred' } });

        // Return a promise to wait for any asynchronous DOM updates.
        return Promise.resolve().then(() => {
            // Assert
            expect(handler).toHaveBeenCalled();
            expect(handler.mock.calls[0][0].detail.title).toBe('Error loading billings');
            expect(handler.mock.calls[0][0].detail.variant).toBe('error');
        });
    });
});