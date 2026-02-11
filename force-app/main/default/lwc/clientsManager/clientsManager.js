import { LightningElement, wire } from 'lwc';
import getClients from '@salesforce/apex/QwertyCRMController.getClients';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { deleteRecord } from 'lightning/uiRecordApi';
import { refreshApex } from '@salesforce/apex';


export default class ClientsManager extends LightningElement {
    // data
    clients = [];
    allClients = [];
    wiredClientsResult;

    // modal state
    showModal = false;
    recordId = null;
    modalTitle = 'New Client';

    // datatable columns
    columns = [
        { label: 'Name', fieldName: 'Name', sortable: true },
        { label: 'Industry', fieldName: 'Industry', sortable: true },
        { label: 'Phone', fieldName: 'Phone', sortable: true },
        {
            type: 'action',
            typeAttributes: {
                rowActions: [
                    { label: 'Edit', name: 'edit' },
                    { label: 'Delete', name: 'delete' }
                ]
            }
        }
    ];

    // fetch data
    @wire(getClients)
    wiredClients(result) {
        this.wiredClientsResult = result;
        const { data, error } = result;
        if (data) {
            this.allClients = data;
            this.clients = data;
        } else if (error) {
            console.error(error);
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error loading clients',
                    message: error.body ? error.body.message : error.message,
                    variant: 'error'
                })
            );
        }
    }

    /* ---------------- SEARCH ---------------- */
    handleSearch(event) {
        const key = event.target.value.toLowerCase();

        if (!key) {
            this.clients = this.allClients;
            return;
        }

        this.clients = this.allClients.filter(client =>
            Object.values(client)
                .join(' ')
                .toLowerCase()
                .includes(key)
        );
    }

    /* ---------------- MODAL ---------------- */
    openCreateModal() {
        this.recordId = null;
        this.modalTitle = 'New Client';
        this.showModal = true;
    }

    handleRowAction(event) {
        const action = event.detail.action.name;
        const row = event.detail.row;

        if (action === 'edit') {
            this.recordId = row.Id;
            this.modalTitle = 'Edit Client';
            this.showModal = true;
        } else if (action === 'delete') {
            this.handleDelete(row.Id);
        }
    }

    closeModal() {
        this.showModal = false;
    }

    handleSuccess() {
        this.showModal = false;
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: 'Client saved successfully',
                variant: 'success'
            })
        );
        return refreshApex(this.wiredClientsResult);
    }

    handleDelete(recordId) {
        deleteRecord(recordId)
            .then(() => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Success',
                        message: 'Client deleted successfully',
                        variant: 'success'
                    })
                );
                return refreshApex(this.wiredClientsResult);
            })
            .catch((error) => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Error deleting record',
                        message: error.body ? error.body.message : error.message,
                        variant: 'error'
                    })
                );
            });
    }
}
