       IDENTIFICATION DIVISION.
       PROGRAM-ID. ORDER-PROCESSOR.

       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 ITEM-COUNT             PIC 9(3).
       01 ITEM-INDEX             PIC 9(3) VALUE 0.
       01 INPUT-LINE             PIC X(120).
       01 PRICE-TEXT             PIC X(15).
       01 QTY-TEXT               PIC X(10).
       01 STOCK-TEXT             PIC X(10).
       01 DISCOUNT-TEXT          PIC X(10).
       01 SHIPPING-TEXT          PIC X(10).
       01 ITEM-PRICE             PIC 9(9) VALUE 0.
       01 ITEM-QTY               PIC 9(5) VALUE 0.
       01 ITEM-STOCK             PIC 9(5) VALUE 0.
       01 DISCOUNT-PERCENT       PIC 9(3) VALUE 0.
       01 SHIPPING-FEE           PIC 9(9) VALUE 0.
       01 LINE-SUBTOTAL          PIC 9(11)V99 VALUE 0.
       01 SUBTOTAL-AMOUNT        PIC 9(11)V99 VALUE 0.
       01 DISCOUNT-AMOUNT        PIC 9(11)V99 VALUE 0.
       01 GRAND-TOTAL            PIC 9(11)V99 VALUE 0.
       01 SUBTOTAL-OUT           PIC Z(10)9.99.
       01 DISCOUNT-OUT           PIC Z(10)9.99.
       01 SHIPPING-OUT           PIC Z(10)9.99.
       01 TOTAL-OUT              PIC Z(10)9.99.

       PROCEDURE DIVISION.
       MAIN-PROCEDURE.
           ACCEPT ITEM-COUNT
           IF ITEM-COUNT < 1 OR ITEM-COUNT > 100
               DISPLAY "ERROR|Invalid number of order items."
               STOP RUN
           END-IF

           PERFORM VARYING ITEM-INDEX FROM 1 BY 1
               UNTIL ITEM-INDEX > ITEM-COUNT
               ACCEPT INPUT-LINE
               MOVE SPACES TO PRICE-TEXT QTY-TEXT STOCK-TEXT
               UNSTRING INPUT-LINE DELIMITED BY "|"
                   INTO PRICE-TEXT QTY-TEXT STOCK-TEXT
               END-UNSTRING

               IF FUNCTION TEST-NUMVAL(PRICE-TEXT) NOT = 0
                   DISPLAY "ERROR|Invalid product price."
                   STOP RUN
               END-IF
               IF FUNCTION TEST-NUMVAL(QTY-TEXT) NOT = 0
                   DISPLAY "ERROR|Invalid product quantity."
                   STOP RUN
               END-IF
               IF FUNCTION TEST-NUMVAL(STOCK-TEXT) NOT = 0
                   DISPLAY "ERROR|Invalid stock value."
                   STOP RUN
               END-IF

               COMPUTE ITEM-PRICE = FUNCTION NUMVAL(PRICE-TEXT)
               COMPUTE ITEM-QTY = FUNCTION NUMVAL(QTY-TEXT)
               COMPUTE ITEM-STOCK = FUNCTION NUMVAL(STOCK-TEXT)

               IF ITEM-QTY < 1
                   DISPLAY "ERROR|Quantity must be at least 1."
                   STOP RUN
               END-IF
               IF ITEM-QTY > ITEM-STOCK
                   DISPLAY "ERROR|Requested quantity exceeds available stock."
                   STOP RUN
               END-IF

               COMPUTE LINE-SUBTOTAL = ITEM-PRICE * ITEM-QTY
               ADD LINE-SUBTOTAL TO SUBTOTAL-AMOUNT
           END-PERFORM

           ACCEPT DISCOUNT-TEXT
           ACCEPT SHIPPING-TEXT
           IF FUNCTION TEST-NUMVAL(DISCOUNT-TEXT) NOT = 0
               DISPLAY "ERROR|Invalid discount percentage."
               STOP RUN
           END-IF
           IF FUNCTION TEST-NUMVAL(SHIPPING-TEXT) NOT = 0
               DISPLAY "ERROR|Invalid shipping fee."
               STOP RUN
           END-IF

           COMPUTE DISCOUNT-PERCENT =
               FUNCTION NUMVAL(DISCOUNT-TEXT)
           COMPUTE SHIPPING-FEE = FUNCTION NUMVAL(SHIPPING-TEXT)

           IF DISCOUNT-PERCENT > 100
               DISPLAY "ERROR|Discount cannot exceed 100 percent."
               STOP RUN
           END-IF

           COMPUTE DISCOUNT-AMOUNT ROUNDED =
               SUBTOTAL-AMOUNT * DISCOUNT-PERCENT / 100
           COMPUTE GRAND-TOTAL =
               SUBTOTAL-AMOUNT - DISCOUNT-AMOUNT + SHIPPING-FEE

           MOVE SUBTOTAL-AMOUNT TO SUBTOTAL-OUT
           MOVE DISCOUNT-AMOUNT TO DISCOUNT-OUT
           MOVE SHIPPING-FEE TO SHIPPING-OUT
           MOVE GRAND-TOTAL TO TOTAL-OUT

           DISPLAY "OK|" FUNCTION TRIM(SUBTOTAL-OUT) "|"
               FUNCTION TRIM(DISCOUNT-OUT) "|"
               FUNCTION TRIM(SHIPPING-OUT) "|"
               FUNCTION TRIM(TOTAL-OUT)
           STOP RUN.
