import { LightningElement, wire } from 'lwc';
import getBillings from '@salesforce/apex/QwertyCRMController.getBillings';
import sendEmailToCurrentUser from '@salesforce/apex/QwertyCRMController.sendEmailToCurrentUser';
import { refreshApex } from '@salesforce/apex';
import { deleteRecord } from 'lightning/uiRecordApi';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import LightningAlert from 'lightning/alert';
import LightningPrompt from 'lightning/prompt';
import LightningConfirm from 'lightning/confirm';

export default class BillingManager extends LightningElement {
    // data
    billings = [];
    allBillings = [];
    wiredBillingsResult;

    // modal state
    showModal = false;
    recordId = null;
    modalTitle = 'New Bill';
    isLoading = false;

    // datatable columns
    columns = [
        { label: 'Billing Name', fieldName: 'Name', sortable: true },
        { label: 'Project', fieldName: 'ProjectName', sortable: true },
        { label: 'Client', fieldName: 'ClientName', sortable: true },
        { label: 'Amount', fieldName: 'Amount__c', type: 'currency', sortable: true },
        { label: 'Status', fieldName: 'Status__c', sortable: true },
        { label: 'Billing Date', fieldName: 'Billing_Date__c', type: 'date', sortable: true },
        {
            type: 'action',
            typeAttributes: {
                rowActions: [
                    { label: 'Edit', name: 'edit' },
                    { label: 'Delete', name: 'delete' },
                    { label: '💬 Ask Finance Bot', name: 'chat_bot' }
                ]
            }
        }
    ];

    // fetch data
    @wire(getBillings)
    wiredBillings(result) {
        this.wiredBillingsResult = result;
        const { data, error } = result;
        if (data) {
            const mappedData = data.map(record => ({
                ...record,
                ClientName: record.Client__r ? record.Client__r.Name : '',
                ProjectName: record.Project__r ? record.Project__r.Name : ''
            }));
            this.allBillings = mappedData;
            this.billings = mappedData;
        } else if (error) {
            console.error(error);
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error loading billings',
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
            this.billings = this.allBillings;
            return;
        }

        this.billings = this.allBillings.filter(billing =>
            Object.values(billing)
                .join(' ')
                .toLowerCase()
                .includes(key)
        );
    }

    /* ---------------- MODAL ---------------- */
    openCreateModal() {
        this.recordId = null;
        this.modalTitle = 'New Bill';
        this.showModal = true;
    }

    handleRowAction(event) {
        const action = event.detail.action.name;
        const row = event.detail.row;

        if (action === 'edit') {
            this.recordId = row.Id;
            this.modalTitle = 'Edit Bill';
            this.showModal = true;
        } else if (action === 'delete') {
            this.handleDelete(row.Id);
        } else if (action === 'chat_bot') {
            this.handleChatBot(row);
        }
    }

    closeModal() {
        this.showModal = false;
    }

    handleSubmit(event) {
        event.preventDefault();
        const fields = event.detail.fields;
        if (!fields.Name) {
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error',
                    message: 'Billing Name is mandatory',
                    variant: 'error'
                })
            );
        } else {
            this.template.querySelector('lightning-record-edit-form').submit(fields);
        }
    }

    handleSuccess() {
        this.showModal = false;
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: 'Billing saved successfully',
                variant: 'success'
            })
        );
        return refreshApex(this.wiredBillingsResult);
    }

    handleDelete(recordId) {
        deleteRecord(recordId)
            .then(() => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Success',
                        message: 'Billing deleted successfully',
                        variant: 'success'
                    })
                );
                return refreshApex(this.wiredBillingsResult);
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
    /*------Flow Handle---*/
    handleFlowStatusChange(event) {
        // Correct property is 'event.detail', and status is usually 'FINISHED'
        if (event.detail.status === 'FINISHED') {
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: 'Flow completed successfully',
                    variant: 'success'
                })
            );
            this.showModal = false; // modal closed 
            refreshApex(this.wiredBillingsResult);
        }
    }

    /* ---------------- FINANCE CHAT BOT (Agentforce Service Agent) ---------------- */
    async handleChatBot(row) {
        // INTERVIEW TIP: This simulates an interactive 'Agentforce Service Agent'.
        // It uses LightningPrompt to take user input and LightningAlert to show the AI response.
        // We use LightningConfirm to simulate the "Human in the Loop" approval.

        // 1. Ask the user what they want to know (Simulating Chat Input)
        const userQuestion = await LightningPrompt.open({
            message: `How can I assist you with Bill ${row.Name}?`,
            variant: 'headerless',
            label: 'Finance Assistant',
            defaultValue: 'Why is this bill flagged?', // Pre-filled for demo convenience
        });

        // If user cancels the prompt, stop here
        if (!userQuestion) return;

        // 2. Simulate AI Analysis & Response
        // In a real project, you would send 'userQuestion' and 'row.Id' to an Apex Controller -> Einstein
        
        // 2. Simulate AI Analysis (The "Brain")
        const analysis = `🤖 FINANCE ASSISTANT ANALYSIS\n\n` +
            `❓ Your Query: "${userQuestion}"\n\n` +
            `⚙️ Agent Actions:\n` +
            `• Checked Historical Data (Analytics) ✅\n` +
            `• Calculated Risk Score (Predictive) ⚠️\n\n` +
            `💡 Insight:\n` +
            `This bill is flagged because the Amount (${row.Amount__c}) is 20% higher than average, and the Risk Score is 85% (High Risk).`;

        // Show the Insight first
        await LightningAlert.open({
            message: analysis,
            theme: 'warning',
            label: 'Agentforce Insight',
        });

        // 3. Simulate AI Action Proposal (The "Hands")
        // Ask for confirmation to perform an action
        const confirmAction = await LightningConfirm.open({
            message: `✅ Recommended Action:\n\nI have drafted an email to the Account Manager to verify the extra charges.\n\nShall I send this email now?`,
            variant: 'headerless',
            label: 'Agentforce Action Proposal',
            theme: 'success',
        });

        // 4. Execute Action based on User Decision
        if (confirmAction) {
            this.isLoading = true; // Spinner ON
            // User clicked "OK"
            try {
                // Call Apex to send REAL email
                await sendEmailToCurrentUser({
                    subject: `🚨 Agentforce Alert: Bill Review for ${row.Name}`,
                    body: `Hello,\n\nAgentforce has flagged a bill for ${row.ClientName}.\n\nReason: Amount (${row.Amount__c}) is significantly higher than average.\n\nPlease review immediately.\n\nRegards,\nAgentforce Finance Bot`
                });

                await LightningAlert.open({
                    message: `✅ Email sent successfully to your inbox!\n\nCheck your email to see the format.`,
                    theme: 'success',
                    label: 'Action Complete',
                });
            } catch (error) {
                await LightningAlert.open({
                    message: `❌ Error sending email: ${error.body ? error.body.message : error.message}`,
                    theme: 'error',
                    label: 'Error',
                });
            } finally {
                this.isLoading = false; // Spinner OFF (chahe success ho ya error)
            }
        } else {
            // User clicked "Cancel"
            await LightningAlert.open({
                message: `❌ Action cancelled. No email was sent.`,
                theme: 'info',
                label: 'Action Cancelled',
            });
        }
    }
}
