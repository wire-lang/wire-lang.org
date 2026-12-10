module Status(input wire busy, input wire fault, output wire led);
    assign led = busy;
    assign led = fault;
endmodule
