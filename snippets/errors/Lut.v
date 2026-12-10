module Lut(input wire [3:0] sel, output wire [7:0] y);
    reg [7:0] squares [0:9];
    initial $readmemh("squares.hex", squares);
    assign y = squares[sel];
endmodule
