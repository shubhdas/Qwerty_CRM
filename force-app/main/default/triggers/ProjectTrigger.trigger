trigger ProjectTrigger on Project__c (before insert, before update, after insert) {

    // ==========================================
    // 1. BEFORE TRIGGER (Validation & Defaults)
    // ==========================================
    // "Save hone se pehle" logic yaha likhte hain.
    // Hamein Record ID ki zaroorat nahi hoti.
    
    if (Trigger.isBefore) {
        for (Project__c proj : Trigger.new) {
            
            // SCENARIO 1: Validation
            // Agar End Date, Start Date se pehle hai, toh Error phenko.
            if (proj.Start_Date__c != null && proj.End_Date__c != null) {
                if (proj.End_Date__c < proj.Start_Date__c) {
                    proj.End_Date__c.addError('End Date cannot be before Start Date.');
                }
            }

            // SCENARIO 2: Default Value
            // Agar Budget khali hai, aur 0 hai to error dega 
            if (proj.Budget__c != null && proj.Budget__c <=0) {
                proj.addError('Project Amount must be greater than zero.'); 
            }
        }
    }

    // ==========================================
    // 2. AFTER TRIGGER (Related Records)
    // ==========================================
    // "Save hone ke baad" logic yaha likhte hain.
    // Hamein Record ID mil chuki hoti hai (proj.Id).
    
    if (Trigger.isAfter && Trigger.isInsert) {
        List<Task> tasksToCreate = new List<Task>();

        for (Project__c proj : Trigger.new) {
            // Naya Project bante hi ek Task create karo
            Task t = new Task();
            t.Subject = 'Kickoff Meeting for ' + proj.Name;
            t.Priority = 'Normal';
            t.Status = 'Not Started';
            t.OwnerId = proj.OwnerId; // Project Owner ko hi Task assign karo
            t.WhatId = proj.Id;       // Task ko Project se link karo (Isliye After Trigger chahiye)
            
            tasksToCreate.add(t);
        }

        if (!tasksToCreate.isEmpty()) {
            try {
                insert tasksToCreate;
            } catch (Exception e) {
                // Agar Task create fail ho jaye, toh Project save ko mat roko
                System.debug('Task creation failed: ' + e.getMessage());
            }
        }
    }
}