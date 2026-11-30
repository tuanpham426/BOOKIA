ALTER TABLE borrow_transactions ADD COLUMN failure_status INTEGER;
ALTER TABLE borrow_transactions ADD COLUMN failure_message VARCHAR(1000);
