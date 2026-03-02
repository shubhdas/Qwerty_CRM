public with sharing class QwertyCRMController {
    public QwertyCRMController() {

    }
    @AuraEnabled(cacheable=true)
    public static List<Lead> getLeads() {
        try {
            return QwertyCRMService.getLeads();
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

    @AuraEnabled(cacheable=true)
    public static List<Account> getClients() {
        try {
            return QwertyCRMService.getClients();
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

    @AuraEnabled(cacheable=true)
    public static List<Task> getTasks() {
        try {
            return QwertyCRMService.getTasks();
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

@AuraEnabled(cacheable=true)
    public static List<Campaign> getCampaigns() {
        try {
            return QwertyCRMService.getCampaigns();
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

@AuraEnabled(cacheable=true)
    public static List<Project__c> getProjects() {
        try {
            return QwertyCRMService.getProjects();
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

@AuraEnabled(cacheable=true)
    public static List<Billing__c> getBillings() {
        try {
            return QwertyCRMService.getBillings();
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

@AuraEnabled
    public static void sendEmailToCurrentUser(String subject, String body) {
        try {
            QwertyCRMService.sendEmailToCurrentUser(subject, body);
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

    @AuraEnabled
    public static String executeProjectBatch() {
        try {
            return QwertyCRMService.executeProjectBatch();
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }
    
    @AuraEnabled
    public static String syncProjectToERP(String projectId) {
        try {
            return QwertyCRMService.syncProjectToERP(projectId);
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

    @AuraEnabled
    public static String createLead(Map<String, Object> leadData) {
        try {
            return QwertyCRMService.createLead(leadData);
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

        //Mixed DML Senario test
        @AuraEnabled
        public static string createProjectAndUpdateUser(){
            try {
                // Step 1: Non-Setup Object (Project) create karein
                Project__c p = new Project__c(
                    Name ='Mixed DML Test Project',
                    Status__c = 'Planning',
                    Start_Date__c = Date.today(),
                    End_Date__c = Date.today().addDays(15),
                    Budget__c = 5000
                );
                
                // Logic moved to Service (Helper method call)
                QwertyCRMService.createProject(p);
                
             // Step 2: Setup Object (User) update karein via Future Method
            // Agar hum yahan direct update karte to "Mixed DML Error" aata.
                QwertyCRMService.updateUserAsync(UserInfo.getUserId(),'updated via Future Method at ' + System.now());
                return 'Success! Project created and User update queued.';
            } catch (Exception e) {
                throw new AuraHandledException(e.getMessage());
            }
        }

    }