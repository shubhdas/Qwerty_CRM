import { LightningElement, api, wire } from 'lwc';
import { publish, MessageContext } from 'lightning/messageService';
import PROJECT_UPDATE_CHANNEL from '@salesforce/messageChannel/ProjectUpdate__c';

export default class ProjectCard extends LightningElement {
    // @api ka matlab: Parent mujhe ye data dega
    @api project; 

    @wire(MessageContext)
    messageContext;

    /* --- LIFECYCLE HOOKS (Child) --- */
    constructor() {
        super();
        console.log('3. Child: constructor() called.');
    }

    connectedCallback() {
        console.log('4. Child: connectedCallback() called.');
    }

    renderedCallback() {
        console.log('5. Child: renderedCallback() called.');
    }

    /* --- EVENT DISPATCH (Child -> Parent) --- */
    handleNotify() {
        // 1. Create Event
        // 'notify' is the name of the event (must be lowercase)
        const event = new CustomEvent('notify', {
            detail: { 
                message: 'Hello from Child Component!', 
                projectId: this.project ? this.project.Id : 'No ID'
            }
        });
        // 2. Fire Event
        this.dispatchEvent(event);
        // LMS Publish
        const payload = { 
            message: 'Hello from Unrelated Component (LMS)!', 
            projectId: this.project ? this.project.Id : 'No ID'
        };

        publish(this.messageContext, PROJECT_UPDATE_CHANNEL, payload);
    }
}
