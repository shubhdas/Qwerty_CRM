public with sharing class QwertyCRMService {
    
    /* ---------------- READ OPERATIONS (QUERIES) ---------------- */
    
    public static List<Lead> getLeads() {
        return [
            SELECT Id, Name, Company, Status, Email, Owner.Name, OwnerId
            FROM Lead
            WITH SECURITY_ENFORCED
            ORDER BY CreatedDate DESC
            LIMIT 50
        ];
    }

    public static List<Account> getClients() {
        return [
            SELECT Id, Name, Industry, Phone, Website
            FROM Account
            ORDER BY CreatedDate DESC
            LIMIT 50
        ];
    }

    public static List<Campaign> getCampaigns() {
        return [
            SELECT Id, Name, Type, Status, StartDate, EndDate
            FROM Campaign
            ORDER BY CreatedDate DESC
            LIMIT 50
        ];
    }

    public static List<Project__c> getProjects() {
        return [
            SELECT Id, Name, Status__c, Start_Date__c, End_Date__c, Budget__c
            FROM Project__c
            ORDER BY CreatedDate DESC
            LIMIT 50
        ];
    }

    public static List<Billing__c> getBillings() {
        return [
            SELECT Id, Name, Client__c, Client__r.Name, Project__c, Project__r.Name, Amount__c, Status__c, Billing_Date__c
            FROM Billing__c
            ORDER BY CreatedDate DESC
            LIMIT 50
        ];
    }

    public static List<Task> getTasks() {
        return [
            SELECT Id, Subject, Status, Priority, ActivityDate, WhoId, WhatId 
            FROM Task 
            ORDER BY ActivityDate DESC 
            LIMIT 50
        ];
    }

    /* ---------------- WRITE OPERATIONS & LOGIC ---------------- */

    public static void sendEmailToCurrentUser(String subject, String body) {
        Messaging.SingleEmailMessage mail = new Messaging.SingleEmailMessage();
        String userEmail = UserInfo.getUserEmail();
        mail.setToAddresses(new List<String>{userEmail});
        mail.setSubject(subject);
        mail.setPlainTextBody(body);
        Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{mail});
    }

    public static String executeProjectBatch() {
        ProjectStatusBatch batch = new ProjectStatusBatch();
        ID batchId = Database.executeBatch(batch);
        return 'Batch Job Started (ID: ' + batchId + ')';
    }

    // Integration Logic (MuleSoft/ERP)
    public static String syncProjectToERP(String projectId) {
        Project__c proj = [SELECT Id, Name, Budget__c, Status__c FROM Project__c WHERE Id = :projectId LIMIT 1];
        
        Http http = new Http();
        HttpRequest req = new HttpRequest();
        
        // Using Named Credential for Security (Best Practice)
        // Syntax: 'callout:CredentialName/path' -> Salesforce automatically handles the base URL
        req.setEndpoint('callout:Mock_ERP/posts'); 
        req.setMethod('POST');
        req.setHeader('Content-Type', 'application/json');
        
        Map<String, Object> payload = new Map<String, Object>{
            'project_id' => proj.Id,
            'project_name' => proj.Name,
            'amount' => proj.Budget__c
        };
        req.setBody(JSON.serialize(payload));
        
        HttpResponse res = http.send(req);
        if (res.getStatusCode() == 201 || res.getStatusCode() == 200) {
            // Parse response from Mock API
            Map<String, Object> responseMap = (Map<String, Object>) JSON.deserializeUntyped(res.getBody());
            // jsonplaceholder returns 'id', so we create a mock Invoice ID
            String invoiceId = 'INV-' + String.valueOf(responseMap.get('id'));
            
            proj.Status__c = 'Billed';
            update proj;
            
            // Prepare JSON Response for UI (To simulate ERP View)
            Map<String, String> uiResponse = new Map<String, String>();
            uiResponse.put('status', 'SUCCESS');
            uiResponse.put('invoiceId', invoiceId);
            uiResponse.put('projectName', proj.Name);
            uiResponse.put('amount', String.valueOf(proj.Budget__c));
            uiResponse.put('date', String.valueOf(Date.today()));
            
            return JSON.serialize(uiResponse);
        } else {
            Map<String, String> errorMap = new Map<String, String>();
            errorMap.put('status', 'ERROR');
            errorMap.put('message', 'ERP Error: ' + res.getStatus());
            return JSON.serialize(errorMap);
        }
    }

    public static void createProject(Project__c p) {
        insert p;
    }

    public static String createLead(Map<String, Object> leadData) {
        Lead newLead = new Lead();
        newLead.FirstName = (String) leadData.get('FirstName');
        newLead.LastName = (String) leadData.get('LastName');
        newLead.Company = (String) leadData.get('Company');
        newLead.Email = (String) leadData.get('Email');
        newLead.Description = (String) leadData.get('Description');
        newLead.Status = 'Open - Not Contacted';
        
        insert newLead;
        return newLead.Id;
    }

    /* ---------------- ASYNC / MIXED DML LOGIC ---------------- */
    
    @future 
    public static void updateUserAsync(String userId, String status){
        User u = [SELECT Id, AboutMe FROM User WHERE Id= :userId LIMIT 1];
        u.AboutMe = status;
        update u;
    }
}
