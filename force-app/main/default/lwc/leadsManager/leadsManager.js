import { LightningElement, wire } from 'lwc';
import getLeads from '@salesforce/apex/QwertyCRMController.getLeads';
import { refreshApex } from '@salesforce/apex';
import { deleteRecord } from 'lightning/uiRecordApi';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import Id from '@salesforce/user/Id';

export default class LeadsManager extends LightningElement {
    // data
    leads = [];
    allLeads = [];
    showAiAgent = false; // Controls visibility of AI section

    // modal state
    wiredLeadsResult;
    showModal = false;
    recordId = null;
    modalTitle = 'New Lead';
    isOwnerDisabled = false;
    currentUserId = Id;

    // datatable columns
    columns;

    constructor() {
        super();
        this.columns = [
            { label: 'Name', fieldName: 'Name', sortable: true },
            { label: 'Company', fieldName: 'Company', sortable: true },
            { label: 'Status', fieldName: 'Status', sortable: true },
            { label: 'Email', fieldName: 'Email', sortable: true },
            { label: 'Lead Owner', fieldName: 'OwnerName', sortable: true },
            {
                type: 'action',
                typeAttributes: {
                    rowActions: this.getRowActions.bind(this)
                }
            }
        ];
    }

    // fetch data
    // Instead of hard-coded filters, use user context
    @wire(getLeads)
    wiredLeads(result) {
        this.wiredLeadsResult = result;
        const { error, data } = result;
        console.log('Leads Data from Apex:', JSON.stringify(data)); // Debugging line
        if (data) {
            // Flatten the data to handle Owner.Name correctly
            const mappedData = data.map(record => ({
                ...record,
                OwnerName: record.Owner ? record.Owner.Name : ''
            }));
            this.leads = mappedData;
            this.allLeads = mappedData;
        } else if (error) {
            // Log the specific error message directly for easier debugging
            console.error('Error loading leads:', error.body ? error.body.message : error);
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error loading leads',
                    message: error.body ? error.body.message : error.message,
                    variant: 'error'
                })
            );
        }
    }

    /* ---------------- AI AGENT HANDLERS ---------------- */
    toggleAiAgent() {
        this.showAiAgent = !this.showAiAgent;
    }

    handleAiLeadCreated() {
        // Refresh the list when AI creates a lead
        refreshApex(this.wiredLeadsResult);
        // Optional: Close the agent after success
        // this.showAiAgent = false; 
    }

    /* ---------------- SEARCH ---------------- */
    handleSearch(event) {
        const key = event.target.value.toLowerCase();

        if (!key) {
            this.leads = this.allLeads;
            return;
        }

        this.leads = this.allLeads.filter(lead =>
            Object.values(lead)
                .join(' ')
                .toLowerCase()
                .includes(key)
        );
    }

    /* ---------------- MODAL ---------------- */
    openCreateModal() {
        this.recordId = null;
        this.modalTitle = 'New Lead';
        this.showModal = true;
        this.lead_owner = '';
    }

    handleRowAction(event) {
        const actionName = event.detail.action.name;
        const row = event.detail.row;

        if (actionName === 'edit') {
            this.recordId = row.Id;
            this.modalTitle = 'Edit Lead';
            this.showModal = true;
        } else if (actionName === 'delete') {
            this.handleDelete(row.Id);
        }
    }

    closeModal() {
        this.showModal = false;
    }

    handleSuccess() {
        this.showModal = false;
        return refreshApex(this.wiredLeadsResult);
    }

    getRowActions(row, doneCallback) {
        const actions = [{ label: 'Edit', name: 'edit' }];
        // Sirf tab delete dikhao jab current user hi owner ho
        if (row.OwnerId === this.currentUserId) {
            actions.push({ label: 'Delete', name: 'delete' });
        }
        doneCallback(actions);
    }

    handleDelete(recordId) {
        deleteRecord(recordId)
            .then(() => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Success',
                        message: 'Lead deleted successfully',
                        variant: 'success'
                    })
                );
                return refreshApex(this.wiredLeadsResult);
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
