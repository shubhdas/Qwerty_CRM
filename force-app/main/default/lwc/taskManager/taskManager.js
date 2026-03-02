import { LightningElement, wire } from 'lwc';
import getTasks from '@salesforce/apex/QwertyCRMController.getTasks'; // Make sure to create this Apex method
import { refreshApex } from '@salesforce/apex';
import { deleteRecord } from 'lightning/uiRecordApi';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class TaskManager extends LightningElement {
    // data
    tasks = [];
    allTasks = [];
    wiredTasksResult;

    // modal state
    showModal = false;
    recordId = null;
    modalTitle = 'New Task';

    // datatable columns
    columns = [
        { label: 'Subject', fieldName: 'Subject', sortable: true },
        { label: 'Status', fieldName: 'Status', sortable: true },
        { label: 'Priority', fieldName: 'Priority', sortable: true },
        { label: 'Due Date', fieldName: 'ActivityDate', type: 'date', sortable: true },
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
    @wire(getTasks)
    wiredTasks(result) {
        this.wiredTasksResult = result;
        const { data, error } = result;
        if (data) {
            this.allTasks = data;
            this.tasks = data;
        } else if (error) {
            console.error(error);
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error loading tasks',
                    message: 'Please ensure getTasks method exists in QwertyCRMController',
                    variant: 'error'
                })
            );
        }
    }

    /* ---------------- SEARCH ---------------- */
    handleSearch(event) {
        const key = event.target.value.toLowerCase();
        if (!key) {
            this.tasks = this.allTasks;
            return;
        }
        this.tasks = this.allTasks.filter(task =>
            (task.Subject && task.Subject.toLowerCase().includes(key)) ||
            (task.Status && task.Status.toLowerCase().includes(key))
        );
    }

    /* ---------------- MODAL ---------------- */
    openCreateModal() {
        this.recordId = null;
        this.modalTitle = 'New Task / Schedule Meeting';
        this.showModal = true;
    }

    handleRowAction(event) {
        const action = event.detail.action.name;
        const row = event.detail.row;

        if (action === 'edit') {
            this.recordId = row.Id;
            this.modalTitle = 'Edit Task';
            this.showModal = true;
        } else if (action === 'delete') {
            this.handleDelete(row.Id);
        }
    }

    closeModal() {
        this.showModal = false;
    }

    handleSubmit(event) {
        event.preventDefault();
        const fields = event.detail.fields;
        this.template.querySelector('lightning-record-edit-form').submit(fields);
    }

    handleSuccess() {
        this.showModal = false;
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: 'Task saved successfully',
                variant: 'success'
            })
        );
        return refreshApex(this.wiredTasksResult);
    }

    handleError(event) {
        console.error('Form Error:', event.detail);
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Error loading form',
                message: event.detail.message || 'Check console for details',
                variant: 'error'
            })
        );
    }

    handleDelete(recordId) {
        deleteRecord(recordId)
            .then(() => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Success',
                        message: 'Task deleted successfully',
                        variant: 'success'
                    })
                );
                return refreshApex(this.wiredTasksResult);
            })
            .catch((error) => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Error deleting task',
                        message: error.body ? error.body.message : error.message,
                        variant: 'error'
                    })
                );
            });
    }
}