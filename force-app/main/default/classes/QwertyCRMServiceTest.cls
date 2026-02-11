@isTest
private class QwertyCRMServiceTest {

    // 1. Setup Test Data
    @testSetup
    static void setupData() {
        // Create Lead
        Lead l = new Lead(FirstName='Test', LastName='Lead', Company='Test Co', Status='Open - Not Contacted');
        insert l;

        // Create Account
        Account acc = new Account(Name='Test Client');
        insert acc;

        // Create Campaign
        Campaign camp = new Campaign(Name='Test Campaign');
        insert camp;

        // Create Project
        Project__c proj = new Project__c(Name='Test Project', Status__c='Planning', Budget__c=1000);
        insert proj;

        // Create Billing
        Billing__c bill = new Billing__c(Name='Test Bill', Project__c=proj.Id, Amount__c=500);
        insert bill;
    }

    // 2. Test Read Operations
    @isTest
    static void testGetMethods() {
        Test.startTest();
        List<Lead> leads = QwertyCRMService.getLeads();
        List<Account> accounts = QwertyCRMService.getClients();
        List<Campaign> campaigns = QwertyCRMService.getCampaigns();
        List<Project__c> projects = QwertyCRMService.getProjects();
        List<Billing__c> billings = QwertyCRMService.getBillings();
        Test.stopTest();

        System.assert(leads.size() > 0, 'Leads should be returned');
        System.assert(accounts.size() > 0, 'Accounts should be returned');
        System.assert(projects.size() > 0, 'Projects should be returned');
    }

    // 3. Test Create Lead Logic
    @isTest
    static void testCreateLead() {
        Map<String, Object> leadData = new Map<String, Object>{
            'FirstName' => 'AI',
            'LastName' => 'Agent',
            'Company' => 'Bot Corp',
            'Email' => 'bot@test.com',
            'Description' => 'Created by Test'
        };

        Test.startTest();
        String leadId = QwertyCRMService.createLead(leadData);
        Test.stopTest();

        System.assertNotEquals(null, leadId, 'Lead ID should be returned');
    }

    // 4. Test Integration (Mocking HTTP)
    @isTest
    static void testSyncProjectToERP() {
        Project__c p = [SELECT Id FROM Project__c LIMIT 1];

        // Set Mock Callout
        Test.setMock(HttpCalloutMock.class, new MockHttpResponseGenerator());

        Test.startTest();
        String result = QwertyCRMService.syncProjectToERP(p.Id);
        Test.stopTest();

        System.assert(result.contains('SUCCESS'), 'Integration should return success JSON');
    }

    // 5. Test Async/Batch Logic
    @isTest
    static void testAsyncLogic() {
        Test.startTest();
        String batchResult = QwertyCRMService.executeProjectBatch();
        
        // Test Future Method
        QwertyCRMService.updateUserAsync(UserInfo.getUserId(), 'Test Status');
        Test.stopTest();

        System.assert(batchResult.contains('Batch Job Started'), 'Batch should start');
    }

    // --- Inner Class for Mocking HTTP Responses ---
    public class MockHttpResponseGenerator implements HttpCalloutMock {
        public HTTPResponse respond(HTTPRequest req) {
            // Create a fake response
            HttpResponse res = new HttpResponse();
            res.setHeader('Content-Type', 'application/json');
            res.setBody('{"id": 101, "title": "foo", "body": "bar", "userId": 1}');
            res.setStatusCode(200);
            return res;
        }
    }
}