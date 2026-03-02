import { LightningElement } from 'lwc';

export default class QwertyAppShell extends LightningElement {
    active = 'leads';

    // 🔹 restore state on refresh
    connectedCallback() {
        const savedTab = sessionStorage.getItem('qwerty_active_tab');
        if (savedTab) {
            this.active = savedTab;
        }
    }

    // getters
    get isLeads() { return this.active === 'leads'; }
    get isClients() { return this.active === 'clients'; }
    get isCampaigns() { return this.active === 'campaigns'; }
    get isTasks() { return this.active === 'tasks'; }
    get isProjects() { return this.active === 'projects'; }
    get isBilling() { return this.active === 'billing'; }

    // css classes
    get leadsClass() { return this.active === 'leads' ? 'active' : ''; }
    get clientsClass() { return this.active === 'clients' ? 'active' : ''; }
    get campaignsClass() { return this.active === 'campaigns' ? 'active' : ''; }
    get tasksClass() { return this.active === 'tasks' ? 'active' : ''; }
    get projectsClass() { return this.active === 'projects' ? 'active' : ''; }
    get billingClass() { return this.active === 'billing' ? 'active' : ''; }

    // handlers (SAVE STATE)
    openLeads() {
        this.setActive('leads');
    }

    openClients() {
        this.setActive('clients');
    }

    openCampaigns() {
        this.setActive('campaigns');
    }
    
    openTasks() {
        this.setActive('tasks');
    }

    openProjects() {
        this.setActive('projects');
    }

    openBilling() {
        this.setActive('billing');
    }

    // 🔹 central state setter
    setActive(tab) {
        this.active = tab;
        sessionStorage.setItem('qwerty_active_tab', tab);
    }
}
