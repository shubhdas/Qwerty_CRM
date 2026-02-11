public class ProjectStatusBatch implements Database.Batchable<sObject>, Database.Stateful {

    // Variables to track success and failure counts across batches
    public Integer successCount = 0;
    public Integer failCount = 0;

    public Database.QueryLocator start(Database.BatchableContext BC){
        // Query optimization: Sirf wahi records lao jo Expired nahi hain aur Date nikal gayi hai
        Date todayDate = Date.today();
        return Database.getQueryLocator([
            SELECT Id, Status__c 
            FROM Project__c 
            WHERE End_Date__c < :todayDate 
            AND Status__c != 'Expired'
        ]);
    }

    public void execute(Database.BatchableContext BC, List<Project__c> scope){
        List<Project__c> toUpdate = new List<Project__c>();
        
        for(Project__c p : scope){
            p.Status__c = 'Expired';
            toUpdate.add(p);
        }
        
        if(!toUpdate.isEmpty()){
            // Partial Success Handling: allOrNone = false
            Database.SaveResult[] results = Database.update(toUpdate, false);
            
            for(Database.SaveResult sr : results){
                if(sr.isSuccess()){
                    successCount++;
                } else {
                    failCount++;
                }
            }
        }
    }

    public void finish(Database.BatchableContext BC){
        // Send Email with Final Counts
        Messaging.SingleEmailMessage mail = new Messaging.SingleEmailMessage();
        String userEmail = UserInfo.getUserEmail();
        mail.setToAddresses(new List<String>{userEmail});
        mail.setSubject('Batch Job Complete: Project Status Update');
        mail.setPlainTextBody('Batch Processing Complete.\n\nTotal Success: ' + successCount + '\nTotal Failed: ' + failCount);
        Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{mail});
    }   
}