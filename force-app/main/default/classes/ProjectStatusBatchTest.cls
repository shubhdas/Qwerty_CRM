@isTest
public class ProjectStatusBatchTest {

    @testSetup
    static void setupData() {
        List<Project__c> projects = new List<Project__c>();
        
        // Loop chala kar 10 projects banayein
        for(Integer i=0; i<10; i++) {
            Project__c p = new Project__c();
            p.Name = 'Test Project ' + i;
            p.Budget__c = 1000;
            p.Status__c = 'In Progress';
            
            // Logic: Pehle 5 ko Past Date do (Expired hone chahiye)
            // Baaki 5 ko Future Date do (Expired nahi hone chahiye)
            if(i < 5) {
                p.End_Date__c = Date.today().addDays(-1); 
            } else {
                p.End_Date__c = Date.today().addDays(10); 
            }
            projects.add(p);
        }
        insert projects;
    }

    @isTest
    static void testBatchExecution() {
        // 1. Test start karein (Limits Reset)
        Test.startTest();
        
        // 2. Batch Class ka instance banayein aur execute karein
        ProjectStatusBatch batch = new ProjectStatusBatch();
        Database.executeBatch(batch);
        
        // 3. Test stop karein (Ye Batch ko force karega complete hone ke liye)
        Test.stopTest();
        
        // 4. Result verify karein (Asserts)
        // Hum expect kar rahe hain ki sirf 5 projects ka status 'Expired' hua ho
        Integer expiredCount = [SELECT COUNT() FROM Project__c WHERE Status__c = 'Expired'];
        System.assertEquals(5, expiredCount, 'Exactly 5 projects should be marked as Expired');
    }
}
