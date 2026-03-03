import { LightningElement, wire } from 'lwc';
import getProjects from '@salesforce/apex/QwertyCRMController.getProjects';
import executeProjectBatch from '@salesforce/apex/QwertyCRMController.executeProjectBatch';
import syncProjectToERP from '@salesforce/apex/QwertyCRMController.syncProjectToERP';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { deleteRecord } from 'lightning/uiRecordApi';
import LightningAlert from 'lightning/alert';

export default class ProjectsManager extends LightningElement {
    // data
    projects = [];
    allProjects = [];
    windowWidth = 0;
    firstProject;
    
    // AI Panel State
    showAiPanel = false;
    aiPanelTitle = '🤖 AI Assistant';
    aiPanelContent = ''; // Holds the analysis text
    aiPanelTheme = 'slds-theme_shade'; // Dynamic background color

    // modal state
    wiredProjectsResult;
    showModal = false;
    showInvoiceModal = false; // For ERP View
    invoiceData = {};         // Stores the fake invoice details
    isEditMode = false;
    recordId = null;
    modalTitle = 'New Project';
    sortedBy;
    sortDirection = 'asc';

    // datatable columns
    columns = [
        { label: 'Project Name', fieldName: 'Name', sortable: true },
        { label: 'Status', fieldName: 'Status__c', sortable: true },
        { 
            label: 'Start Date', 
            fieldName: 'Start_Date__c', 
            type: 'date', 
            sortable: true,
            typeAttributes: {
                day: 'numeric', month: 'short', year: 'numeric'
            } 
        },
        { 
            label: 'End Date', 
            fieldName: 'End_Date__c', 
            type: 'date', 
            sortable: true,
            typeAttributes: {
                day: 'numeric', month: 'short', year: 'numeric',
                timeZone: 'Asia/Kolkata'
            }
        },
        { label: 'Budget', fieldName: 'Budget__c', type: 'currency', sortable: true },
        {
            type: 'action',
            typeAttributes: {
                rowActions: [
                    { label: 'Edit', name: 'edit' },
                    { label: 'Delete', name: 'delete' },
                    { label: '✨ AI Summary', name: 'ai_summary' },
                    { label: '🔮 Predict Success', name: 'predict_success' },
                    { label: '📊 Health Check', name: 'health_check' },
                    { label: '💰 Trigger Billing (Q2C)', name: 'sync_erp' }
                ]
            }
        }
    ];

    // fetch data
    @wire(getProjects)
    wiredProjects(result) {
        this.wiredProjectsResult = result;
        const { data, error } = result;
        if (data) {
            console.warn('--- Server Data Arrived (Triggering Child Render) ---');
            this.allProjects = data;
            this.projects = data;
            
            if(data.length > 0){
                this.firstProject =data[0];
            } else {
                // Fallback: Agar koi record nahi hai, tab bhi Child ko render karo taaki logs dikhein
                this.firstProject = { Name: 'Test Project (No Data Found)', Status__c: 'Test' };
            }
        } else if (error) {
            console.error(error);
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error loading projects',
                    message: error.body ? error.body.message : error.message,
                    variant: 'error'
                })
            );
        }
    }
    constructor(){
        super();
        console.warn('1. Parent: constructor() called. ' + Date.now());
    }

     /* ---------------- LIFECYCLE HOOKS ---------------- */
    connectedCallback(){
        // 1. Initialize data: Abhi ki width kya hai?
        this.windowWidth = window.innerWidth;
        console.warn('2. Parent: connectedCallback() called. ' + Date.now());
        // 2. Add Event Listener: Jab bhi screen resize ho, width update karo
        // Hum arrow function use kar rahe hain taaki 'this' sahi rahe
        this.resizeHandler = () =>{
        this.windowWidth =window.innerWidth;
        };
        window.addEventListener('resize', this.resizeHandler);
    }
    disconnectedCallback(){
        // 3. Cleanup: Component hatne par listener bhi hata do (Memory Leak Prevention)
        window.removeEventListener('resize', this.resizeHandler);
    }
    renderedCallback(){
        console.warn('6. Parent: renderedCallback() called. ' + Date.now());
    }

    /* ---------------- AI PANEL HANDLER ---------------- */
    toggleAiPanel() {
        this.showAiPanel = !this.showAiPanel;
    }
    
    /* ---------------- SORTING ---------------- */
    handleSort(event) {
        const { fieldName: sortedBy, sortDirection } = event.detail;
        const cloneData = [...this.projects];

        cloneData.sort(this.sortBy(sortedBy, sortDirection === 'asc' ? 1 : -1));
        this.projects = cloneData;
        this.sortedBy = sortedBy;
        this.sortDirection = sortDirection;
    }

    sortBy(field, reverse, primer) {
        const key = primer
            ? function (x) {
                return primer(x[field]);
            }
            : function (x) {
                return x[field];
            };

        return function (a, b) {
            a = key(a);
            b = key(b);
            return reverse * ((a > b) - (b > a));
        };
    }

    /* ---------------- SEARCH ---------------- */
    handleSearch(event) {
        const key = event.target.value.toLowerCase();
 
        if (!key) {
            this.projects = this.allProjects;
            return;
        }
 
        this.projects = this.allProjects.filter(project => {
            const name = project.Name ? project.Name.toLowerCase() : '';
            const status = project.Status__c ? project.Status__c.toLowerCase() : '';
            return name.includes(key) || status.includes(key);
        }
        );
    }

    /* ---------------- MODAL ---------------- */
    openCreateModal() {
        this.recordId = null;
        this.modalTitle = 'New Project';
        this.isEditMode = false; // Flow dikhana hai
        this.showModal = true;
    }

    handleRowAction(event) {
        const action = event.detail.action.name;
        const row = event.detail.row;

        if (action === 'edit') {
            this.recordId = row.Id;
            this.modalTitle = 'Edit Project';
            this.isEditMode = true; // Edit Form dikhana hai
            this.showModal = true;
        } else if (action === 'delete') {
            this.handleDelete(row.Id);
        } else if (action === 'ai_summary') {
            this.handleAISummary(row);
        } else if (action === 'predict_success') {
            this.handlePredictiveAI(row);
        } else if (action === 'health_check') {
            this.handleAnalyticsAI(row);
        } else if (action === 'sync_erp') {
            this.handleSyncERP(row);
        }
    }

    closeModal() {
        this.showModal = false;
    }

    closeInvoiceModal() {
        this.showInvoiceModal = false;
    }

    handleSuccess() {
        this.showModal = false;
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: 'Project saved successfully',
                variant: 'success'
            })
        );
        return refreshApex(this.wiredProjectsResult);
    }

    handleDelete(recordId) {
        deleteRecord(recordId)
            .then(() => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Success',
                        message: 'Project deleted successfully',
                        variant: 'success'
                    })
                );
                return refreshApex(this.wiredProjectsResult);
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

    /* ---------------- AGENTFORCE / EINSTEIN ---------------- */
    async handleAISummary(row) {
        // INTERVIEW TIP: Explain that in a real scenario, this method would call an Apex Controller.
        // That Apex Controller would use 'ConnectApi.EinsteinLLM' to invoke a Prompt Template
        // passing the Project Record ID as an input.

        const aiResponse = `🤖 AGENTFORCE ANALYSIS: ${row.Name}\n\n` +
            `📌 Status: ${row.Status__c}\n` +
            `📅 Timeline: Ends on ${row.End_Date__c}\n\n` +
            `💡 AI Recommendation:\nBased on the budget of ${row.Budget__c}, ensure all vendor invoices are submitted by next Friday to avoid overruns.`;

        // Display in Panel instead of Alert
        this.aiPanelTitle = `✨ AI Summary: ${row.Name}`;
        this.aiPanelContent = aiResponse;
        this.aiPanelTheme = 'slds-theme_info';
        this.showAiPanel = true;
    }

    /* ---------------- PREDICTIVE AI (Einstein Discovery) ---------------- */
    async handlePredictiveAI(row) {
        // INTERVIEW TIP: Explain that this simulates 'Einstein Discovery'.
        // In real life, this calls an API to get a score from a deployed Model.

        // Simulating a random score for demo
        const score = Math.floor(Math.random() * (98 - 60 + 1)) + 60;

        const message = `🔮 EINSTEIN DISCOVERY PREDICTION\n\n` +
            `🎯 Success Likelihood: ${score}%\n\n` +
            `📋 Top Predictors:\n` +
            `   1. Budget is sufficient (+)\n` +
            `   2. End Date is approaching (-)\n` +
            `   3. Project Status is Active (+)`;

        // Display in Panel
        this.aiPanelTitle = `🔮 Prediction: ${row.Name}`;
        this.aiPanelContent = message;
        this.aiPanelTheme = 'slds-theme_success';
        this.showAiPanel = true;
    }

    /* ---------------- ANALYTICS AI (CRM Analytics) ---------------- */
    async handleAnalyticsAI(row) {
        // INTERVIEW TIP: Explain that this is 'Custom LWC Analytics'.
        // Since we don't have Tableau, we calculate metrics using JS/Apex directly in the component.

        // 1. Calculate Days Remaining dynamically (Real Logic)
        const endDate = new Date(row.End_Date__c);
        const today = new Date();
        const diffTime = endDate - today;
        const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        // 2. Determine Status based on calculation
        let status = daysRemaining >= 0 ? '✅ On Track' : '⚠️ Overdue';
        if (daysRemaining >= 0 && daysRemaining < 7) {
            status = '🔥 Critical (Due soon)';
        }

        this.aiPanelTitle = `📊 Health Check: ${row.Name}`;
        this.aiPanelContent = `💰 Budget Burn Rate: 45% (Calculated via JS)\n` +
                              `⏳ Days Remaining: ${daysRemaining} Days\n` +
                              `🚦 Status: ${status}`;
        this.aiPanelTheme = 'slds-theme_warning';
        this.showAiPanel = true;
    }

    /* ---------------- INTEGRATION (MuleSoft / Q2C) ---------------- */
    async handleSyncERP(row) {
        try {
            const resultJSON = await syncProjectToERP({ projectId: row.Id });
            const result = JSON.parse(resultJSON); // Parse the JSON response

            if (result.status === 'SUCCESS') {
                this.invoiceData = result;
                this.showInvoiceModal = true; // Open the "Fake ERP" Modal
                
                await refreshApex(this.wiredProjectsResult);
            } else {
                // Handle Error
                await LightningAlert.open({
                    message: result.message,
                    theme: 'error',
                    label: 'Integration Failed',
                });
            }
        } catch (error) {
            console.error(error);
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'ERP Sync Error',
                    message: 'An unexpected error occurred while trying to sync. Please check the console or contact support.',
                    variant: 'error'
                })
            );
        }
    }

    /*---Batch class--*/
    async handleRunBatch() {
        try {
            const result = await executeProjectBatch();
            console.log(result);
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: result + 'check your email result.',
                    variant: 'success'
                })
            );
        }
        catch (error) {
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'error running batch job',
                    message: error.body ? error.body.message : error.message,
                    variant: 'error'
                })
            );
        }
    }

    /* ---------------- FLOW HANDLER ---------------- */
    handleFlowStatusChange(event) {
        // Jab Flow finish ho jaye (User 'Finish' button dabaye)
        if (event.detail.status === 'FINISHED') {
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: 'Project created via Flow!',
                    variant: 'success'
                })
            );
            this.showModal = false; // Modal band karein
            // Fire-and-forget refresh; do not return a value to keep method void
            refreshApex(this.wiredProjectsResult); // Data refresh karein
        }
        // No return value expected for event handler
    }

    /* ---------------- CHILD EVENT HANDLER ---------------- */
    async handleChildNotification(event) {
        // Data received from Child via 'detail'
        const childData = event.detail;
        
        await LightningAlert.open({
            message: `Parent Received:\n"${childData.message}"\nProject ID: ${childData.projectId}`,
            theme: 'success',
            label: 'Event Received from Child',
        });
    }
}
