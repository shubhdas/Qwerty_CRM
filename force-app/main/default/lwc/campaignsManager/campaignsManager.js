import { LightningElement, wire } from 'lwc';
import getCampaigns from '@salesforce/apex/QwertyCRMController.getCampaigns';
import { refreshApex } from '@salesforce/apex';
import { deleteRecord } from 'lightning/uiRecordApi';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class CampaignsManager extends LightningElement {
    // data
    campaigns = [];
    allCampaigns = [];
    wiredCampaignsResult;

    // modal state
    showModal = false;
    recordId = null;
    modalTitle = 'New Campaign';

    // datatable columns
    columns = [
        { label: 'Name', fieldName: 'Name', sortable: true },
        { label: 'Type', fieldName: 'Type', sortable: true },
        { label: 'Status', fieldName: 'Status', sortable: true },
        { label: 'Start Date', fieldName: 'StartDate', type: 'date', sortable: true },
        { label: 'End Date', fieldName: 'EndDate', type: 'date', sortable: true },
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
    @wire(getCampaigns)
    wiredCampaigns(result) {
        this.wiredCampaignsResult = result;
        const { data, error } = result;
        if (data) {
            this.allCampaigns = data;
            this.campaigns = data;
        } else if (error) {
            console.error(error);
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error loading campaigns',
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
            this.campaigns = this.allCampaigns;
            return;
        }

        this.campaigns = this.allCampaigns.filter(campaign =>
            Object.values(campaign)
                .join(' ')
                .toLowerCase()
                .includes(key)
        );
    }

    /* ---------------- MODAL ---------------- */
    openCreateModal() {
        this.recordId = null;
        this.modalTitle = 'New Campaign';
        this.showModal = true;
    }

    handleRowAction(event) {
        const action = event.detail.action.name;
        const row = event.detail.row;

        if (action === 'edit') {
            this.recordId = row.Id;
            this.modalTitle = 'Edit Campaign';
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
                message: 'Campaign saved successfully',
                variant: 'success'
            })
        );
        return refreshApex(this.wiredCampaignsResult);
    }

    handleDelete(recordId) {
        deleteRecord(recordId)
            .then(() => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Success',
                        message: 'Campaign deleted successfully',
                        variant: 'success'
                    })
                );
                return refreshApex(this.wiredCampaignsResult);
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
