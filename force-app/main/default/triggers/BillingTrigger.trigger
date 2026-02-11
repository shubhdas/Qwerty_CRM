trigger BillingTrigger on Billing__c (before insert, before update, after insert) {

    // ====================================================
    // 1. BEFORE TRIGGER: Validation (Rokna)
    // ====================================================
    // Logic: Bill save hone se pehle check karo ki Amount sahi hai ya nahi.
    // Kyu Before? Kyunki agar data galat hai, toh database tak jane hi mat do.
    
    if (Trigger.isBefore) {
        for (Billing__c bill : Trigger.new) {
            // Rule: Amount negative ya zero nahi ho sakta
            if (bill.Amount__c != null && bill.Amount__c <= 0) {
                bill.addError('Billing Amount must be greater than zero.'); 
                // addError record ko save hone se rok dega aur UI par error dikhayega.
            }
        }
    }

    // ====================================================
    // 2. AFTER TRIGGER: Parent Update (Asar)
    // ====================================================
    // Logic: Bill save ho gaya. Ab Parent Client (Account) ko update karo.
    // Kyu After? Kyunki hum dusre object (Account) ko update kar rahe hain.
    // Isme humein SOQL query karni padegi, isliye Bulkification zaroori hai.

    if (Trigger.isAfter && Trigger.isInsert) {
        // Step 1: Saare Parent Account IDs collect karo
        Set<Id> accountIds = new Set<Id>();
        for (Billing__c bill : Trigger.new) {
            if (bill.Client__c != null) {
                accountIds.add(bill.Client__c);
            }
        }

        // Step 2: Agar IDs mili hain, toh Accounts ko query karke update karo
        if (!accountIds.isEmpty()) {
            List<Account> accountsToUpdate = [SELECT Id, Description FROM Account WHERE Id IN :accountIds];
            
            for (Account acc : accountsToUpdate) {
                // Description field mein aaj ki date daal rahe hain example ke liye
                acc.Description = 'Latest Bill Generated on: ' + Date.today().format();
            }
            
            // Step 3: Changes save karo
            update accountsToUpdate;
        }
    }
}