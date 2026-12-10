module Loop(input wire a, output wire x, output wire y);
    assign x = y ^ a;
    assign y = ~x;
endmodule
